"""Classical estimators, fold-local preprocessing and nested model selection."""

import numpy as np

from .config import FEATURE_GROUPS, SEED

from sklearn.base import BaseEstimator, ClassifierMixin, RegressorMixin, TransformerMixin, clone
from sklearn.compose import ColumnTransformer, TransformedTargetRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.metrics import (accuracy_score, balanced_accuracy_score, f1_score, roc_auc_score,
                             mean_absolute_error, mean_squared_error, r2_score, make_scorer)
from sklearn.model_selection import (GridSearchCV, GroupKFold, LeaveOneGroupOut, RepeatedStratifiedKFold,
                                     StratifiedKFold, ShuffleSplit)
from sklearn.neural_network import MLPClassifier, MLPRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.svm import SVR, LinearSVR
from sklearn.linear_model import Ridge
from scipy.spatial.distance import cdist
from scipy.special import softmax




class GRNNClassifier(ClassifierMixin, BaseEstimator):
    def __init__(self, sigma=0.5, balance_classes=True):
        self.sigma = sigma
        self.balance_classes = balance_classes

    def fit(self, X, y):
        self.X_ = np.asarray(X, dtype=float)
        labels = np.asarray(y)
        if not np.array_equal(np.unique(labels), [0, 1]):
            raise ValueError("Binary GRNN requires labels 0 and 1.")
        self.y_ = labels.astype(int)
        self.classes_, count = np.unique(self.y_, return_counts=True)
        if not np.array_equal(self.classes_, [0, 1]):
            raise ValueError("Binary GRNN requires both classes.")
        self.log_prior_weights_ = -np.log(count[self.y_]) if self.balance_classes else np.zeros(len(self.y_))
        self.n_features_in_ = self.X_.shape[1]
        return self

    def predict_proba(self, X):
        distance = cdist(np.asarray(X), self.X_, metric="sqeuclidean")
        weights = softmax(-distance / (2 * self.sigma**2) + self.log_prior_weights_, axis=1)
        p = weights @ self.y_
        return np.column_stack([1 - p, p])

    def predict(self, X):
        return (self.predict_proba(X)[:, 1] >= 0.5).astype(int)


class LSSVMRegressor(RegressorMixin, BaseEstimator):
    def __init__(self, C=10.0, gamma=0.1):
        self.C = C
        self.gamma = gamma

    def fit(self, X, y):
        self.X_ = np.asarray(X, dtype=float)
        y = np.asarray(y).ravel()
        kernel = np.exp(-self.gamma * cdist(self.X_, self.X_, metric="sqeuclidean"))
        n = len(y)
        system = np.empty((n + 1, n + 1))
        system[0, 0] = 0
        system[0, 1:] = 1
        system[1:, 0] = 1
        system[1:, 1:] = kernel + np.eye(n) / self.C
        solution = np.linalg.solve(system, np.r_[0, y])
        self.intercept_, self.alpha_ = solution[0], solution[1:]
        self.n_features_in_ = self.X_.shape[1]
        return self

    def predict(self, X):
        kernel = np.exp(-self.gamma * cdist(np.asarray(X), self.X_, metric="sqeuclidean"))
        return kernel @ self.alpha_ + self.intercept_


def numeric_preprocessor():
    return Pipeline([("imputer", SimpleImputer(strategy="median", add_indicator=True, keep_empty_features=True)),
                     ("scale", StandardScaler())])


CLASS_MODELS = {
    "BP": MLPClassifier(hidden_layer_sizes=(10,), solver="lbfgs", alpha=1.0, max_iter=1200, random_state=SEED),
    "GRNN": GRNNClassifier(),
    "PSO-GRNN": GRNNClassifier(),
    "MLP": MLPClassifier(hidden_layer_sizes=(100,), solver="adam", alpha=1.0, learning_rate_init=0.003,
                         max_iter=1000, early_stopping=True, n_iter_no_change=25, random_state=SEED),
}
CLASS_CANDIDATES = {"BP": [{"alpha": x} for x in [0.1, 1.0, 10.0]],
                    "GRNN": [{"sigma": x} for x in [0.15, 0.5, 1.5, 4.0]],
                    "MLP": [{"alpha": x} for x in [0.1, 1.0, 10.0]]}
REG_MODELS = {
    "SVM": SVR(C=10.0, gamma=0.1, epsilon=0.1),
    "LS-SVM": LSSVMRegressor(C=10.0, gamma=0.1),
    "RF": RandomForestRegressor(n_estimators=100, min_samples_leaf=3, max_features=1.0,
                                random_state=SEED, n_jobs=1),
    "MLP": MLPRegressor(hidden_layer_sizes=(100, 50), alpha=1.0, learning_rate_init=0.003,
                        max_iter=800, early_stopping=True, n_iter_no_change=25, random_state=SEED),
    "LinearSVR": LinearSVR(C=1.0, epsilon=0.1, dual=False, loss="squared_epsilon_insensitive",
                          max_iter=20000, random_state=SEED),
}
REG_CANDIDATES = {
    "SVM": [{"C": c, "gamma": g} for c in [1.0, 10.0, 100.0] for g in [0.01, 0.1, 1.0]],
    "LS-SVM": [{"C": c, "gamma": g} for c in [0.1, 10.0, 1000.0] for g in [0.01, 0.1, 1.0]],
    "RF": [{"min_samples_leaf": n, "max_features": 1.0} for n in [1, 3, 7]],
    "MLP": [{"alpha": n} for n in [0.1, 1.0, 10.0]],
    "LinearSVR": [{"C": n} for n in [0.1, 1.0, 10.0]],
}


def make_classifier(name, parameters=None):
    model = clone(CLASS_MODELS[name])
    if parameters:
        model.set_params(**parameters)
    return Pipeline([("preprocess", numeric_preprocessor()), ("model", model)])


def make_regressor(name, parameters=None, preprocessing=None):
    model = clone(REG_MODELS[name])
    if parameters:
        model.set_params(**parameters)
    pipeline = Pipeline([("preprocess", clone(preprocessing) if preprocessing is not None else numeric_preprocessor()),
                         ("model", model)])
    return TransformedTargetRegressor(regressor=pipeline, transformer=StandardScaler())


def particle_swarm_sigma(X, y, splits, seed):
    prepared = []
    for train, valid in splits:
        transform = numeric_preprocessor()
        x_train = transform.fit_transform(X[train])
        x_valid = transform.transform(X[valid])
        distances = cdist(x_valid, x_train, metric="sqeuclidean")
        counts = np.bincount(y[train], minlength=2)
        prepared.append((distances, y[train], -np.log(counts[y[train]]), y[valid]))

    def fitness(log_sigma):
        losses = []
        for distance, train_y, prior_weight, valid_y in prepared:
            weights = softmax(-distance / (2 * np.exp(log_sigma)**2) + prior_weight, axis=1)
            probability = weights @ train_y
            losses.append(np.mean([np.mean((probability[valid_y == c] - c)**2) for c in [0, 1]]))
        return float(np.mean(losses))

    rng = np.random.default_rng(seed)
    low, high = np.log(0.05), np.log(5.0)
    position = rng.uniform(low, high, 12)
    velocity = np.zeros(12)
    personal = position.copy()
    scores = np.array([fitness(p) for p in position])
    best = personal[np.argmin(scores)]
    for _ in range(20):
        velocity = (0.72 * velocity + 1.49 * rng.random(12) * (personal - position)
                    + 1.49 * rng.random(12) * (best - position))
        position = np.clip(position + velocity, low, high)
        current = np.array([fitness(p) for p in position])
        improved = current < scores
        personal[improved], scores[improved] = position[improved], current[improved]
        best = personal[np.argmin(scores)]
    return float(np.exp(best)), float(scores.min())


def tune_classifier(name, X, y, seed):
    splits = list(StratifiedKFold(3, shuffle=True, random_state=seed).split(X, y))
    if name == "PSO-GRNN":
        sigma, score = particle_swarm_sigma(X, y, splits, seed)
        parameters = {"sigma": sigma}
        inner_accuracy = []
        for train, valid in splits:
            fitted = make_classifier(name, parameters).fit(X[train], y[train])
            inner_accuracy.append(balanced_accuracy_score(y[valid], fitted.predict(X[valid])))
        model = make_classifier(name, parameters).fit(X, y)
        return model, parameters, -float(np.mean(inner_accuracy))
    grid = [{f"model__{key}": [value] for key, value in item.items()} for item in CLASS_CANDIDATES[name]]
    search = GridSearchCV(make_classifier(name), grid, cv=splits, scoring="balanced_accuracy",
                          n_jobs=1, error_score="raise")
    search.fit(X, y)
    parameters = {key.removeprefix("model__"): value for key, value in search.best_params_.items()}
    return search.best_estimator_, parameters, -float(search.best_score_)


def tune_regressor(name, X, y, groups, seed, preprocessing=None):
    splits = list(LeaveOneGroupOut().split(X, y, groups))
    grid = [{f"regressor__model__{key}": [value] for key, value in item.items()} for item in REG_CANDIDATES[name]]
    search = GridSearchCV(make_regressor(name, preprocessing=preprocessing), grid, cv=splits,
                          scoring=EVENT_MAE_SCORER, n_jobs=1, error_score="raise")
    search.fit(X, y)
    parameters = {key.removeprefix("regressor__model__"): value for key, value in search.best_params_.items()}
    return search.best_estimator_, parameters, -float(search.best_score_), splits


def regression_scores(y, prediction):
    return {"MAE": float(mean_absolute_error(y, prediction)), "MSE": float(mean_squared_error(y, prediction)),
            "R2": float(r2_score(y, prediction))}


def classification_scores(y, probability):
    prediction = (probability >= 0.5).astype(int)
    return {"accuracy": float(accuracy_score(y, prediction)),
            "balanced_accuracy": float(balanced_accuracy_score(y, prediction)),
            "macro_F1": float(f1_score(y, prediction, average="macro", zero_division=0)),
            "AUROC": float(roc_auc_score(y, probability)),
            "sensitivity": float(np.mean(prediction[y == 1] == 1)),
            "specificity": float(np.mean(prediction[y == 0] == 0))}




class LogAmplitudeTransformer(TransformerMixin, BaseEstimator):
    def __init__(self, indices=()):
        self.indices = indices

    def fit(self, X, y=None):
        self.n_features_in_ = np.asarray(X).shape[1]
        return self

    def transform(self, X):
        values = np.asarray(X, dtype=float).copy()
        if self.indices:
            amplitudes = np.abs(values[:, self.indices])
            if np.any(amplitudes <= 0):
                raise ValueError("Log-amplitude features require nonzero excursions.")
            values[:, self.indices] = np.log10(amplitudes)
        return values


def magnitude_preprocessor(group_name, amplitude_scale):
    columns = FEATURE_GROUPS[group_name]
    indices = tuple(index for index, name in enumerate(columns)
                    if name in ["std", "max_value", "min_value"]) if amplitude_scale == "log" else ()
    return Pipeline([("amplitude", LogAmplitudeTransformer(indices)), ("numeric", numeric_preprocessor())])


def make_magnitude_regressor(name, group_name, parameters=None, amplitude_scale="raw"):
    return make_regressor(name, parameters, magnitude_preprocessor(group_name, amplitude_scale))


def event_mean_error(truth, prediction):
    return abs(float(np.mean(truth) - np.mean(prediction)))


EVENT_MAE_SCORER = make_scorer(event_mean_error, greater_is_better=False)
