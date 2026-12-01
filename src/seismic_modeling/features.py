"""Scale-preserving preprocessing, regularized sample entropy and signal features."""

import numpy as np
import pywt
from numpy.lib.stride_tricks import sliding_window_view
from PyEMD import EMD
from scipy.fft import dct
from scipy.signal import butter, sosfiltfilt, hilbert, welch
from scipy.spatial import cKDTree

from .config import BAND_EDGES, FEATURE_CONFIG, FS


def preprocess_waveform(signal):
    sos = butter(FEATURE_CONFIG["butter_order"], FEATURE_CONFIG["lowpass_hz"], fs=FS, output="sos")
    filtered = sosfiltfilt(sos, np.asarray(signal, dtype=float))
    coeffs = pywt.wavedec(filtered, FEATURE_CONFIG["wavelet"], level=FEATURE_CONFIG["wavelet_level"])
    sigma = np.median(np.abs(coeffs[-1] - np.median(coeffs[-1]))) / 0.67448975
    threshold = sigma * np.sqrt(2 * np.log(len(filtered)))
    denoised = pywt.waverec([coeffs[0]] + [pywt.threshold(c, threshold, "soft") for c in coeffs[1:]],
                            FEATURE_CONFIG["wavelet"])[:len(filtered)]
    return denoised


def sample_entropy(values, m=2, r_fraction=0.2):
    values = np.asarray(values, dtype=float)
    finite_values = values[np.isfinite(values)]
    if finite_values.size < m + 3:
        return np.nan, np.nan, 0, 0
    tolerance = r_fraction * np.std(finite_values)
    templates = sliding_window_view(values, m + 1)
    templates = np.ascontiguousarray(templates[np.isfinite(templates).all(axis=1)])
    n = len(templates)
    if n < 2:
        return np.nan, np.nan, 0, 0
    if tolerance == 0:
        return 0.0, 0.0, n * (n - 1) // 2, n * (n - 1) // 2
    def pairs(points):
        tree = cKDTree(np.ascontiguousarray(points))
        return int((tree.count_neighbors(tree, tolerance, p=np.inf) - n) // 2)
    b_count = pairs(templates[:, :m])
    a_count = pairs(templates)
    if a_count > b_count:
        raise ArithmeticError("Extended-template matches exceed prefix matches.")
    raw = -np.log(a_count / b_count) if a_count and b_count else np.nan
    smooth = -np.log((a_count + 0.5) / (b_count + 1.0)) if b_count else np.nan
    return float(smooth), float(raw), a_count, b_count


def hht_features(imfs):
    entropy_if = []
    entropy_ae = []
    diagnostics = []
    sequences = []
    for k, imf in enumerate(imfs[:3]):
        analytic = hilbert(imf)
        envelope = np.abs(analytic)
        frequency = np.diff(np.unwrap(np.angle(analytic))) * FS / (2 * np.pi)
        energy = envelope ** 2
        trim = max(1, int(len(imf) * FEATURE_CONFIG["edge_trim_fraction"]))
        valid = ((frequency >= 0) & (frequency <= FS / 2)
                 & (envelope[:-1] >= FEATURE_CONFIG["if_envelope_floor_fraction"] * np.max(envelope)))
        quality_frequency = np.where(valid, frequency, np.nan)[trim:-trim]
        quality_energy = energy[trim:-trim]
        ent_if = sample_entropy(quality_frequency, FEATURE_CONFIG["entropy_m"], FEATURE_CONFIG["entropy_r_fraction"])
        ent_ae = sample_entropy(quality_energy, FEATURE_CONFIG["entropy_m"], FEATURE_CONFIG["entropy_r_fraction"])
        entropy_if.append(ent_if[0])
        entropy_ae.append(ent_ae[0])
        diagnostics.append({
            "imf": k + 1, "negative_if_fraction": float(np.mean(frequency < 0)),
            "above_nyquist_fraction": float(np.mean(frequency > FS / 2)),
            "invalid_if_fraction": float(np.mean(~valid)),
            "raw_if_entropy_defined": bool(np.isfinite(ent_if[1])),
            "raw_ae_entropy_defined": bool(np.isfinite(ent_ae[1])),
            "if_matches_m": ent_if[3], "if_matches_m_plus_1": ent_if[2],
            "ae_matches_m": ent_ae[3], "ae_matches_m_plus_1": ent_ae[2],
        })
        sequences.append((quality_frequency, quality_energy))
    return np.array(entropy_if + [np.nan] * (3 - len(entropy_if))
                    + entropy_ae + [np.nan] * (3 - len(entropy_ae))), diagnostics, sequences


def decompose(signal):
    scale = np.std(signal)
    if scale == 0:
        raise ValueError("Constant waveforms do not support EMD.")
    emd = EMD(nbsym=FEATURE_CONFIG["emd_nbsym"], MAX_ITERATION=FEATURE_CONFIG["emd_max_iteration"])
    emd.emd(signal / scale)
    imfs, residue = emd.get_imfs_and_residue()
    return imfs, residue


def spectral_features(signal):
    freq, density = welch(signal, fs=FS, window="hann", nperseg=1024, detrend="constant", scaling="density")
    power = density.sum()
    if power <= 0:
        raise ValueError("No spectral energy.")
    ratios = []
    for lo, hi in zip(BAND_EDGES[:-1], BAND_EDGES[1:]):
        inside = (freq >= lo) & ((freq <= hi) if hi == FS / 2 else (freq < hi))
        ratios.append(float(density[inside].sum() / power))
    centered = signal - np.mean(signal)
    return ratios + [float(np.sum(freq * density) / power),
                     float(freq[np.argmax(density)]),
                     float(np.mean(np.diff(np.signbit(centered))))]


def temporal_delta(matrix):
    padded = np.pad(matrix, ((2, 2), (0, 0)), mode="edge")
    return sum(k * (padded[2+k:2+k+len(matrix)] - padded[2-k:2-k+len(matrix)])
               for k in (1, 2)) / 10.0


def mfcc_sequences(signal):
    scale = np.max(np.abs(signal))
    if scale == 0:
        return [np.array([np.nan])] * 3
    normalized = signal / scale
    emphasized = np.r_[normalized[0], normalized[1:] - FEATURE_CONFIG["mfcc_preemphasis"] * normalized[:-1]]
    window, hop = FEATURE_CONFIG["mfcc_window"], FEATURE_CONFIG["mfcc_hop"]
    n_frames = 1 + int(np.ceil(max(0, len(emphasized) - window) / hop))
    padded = np.pad(emphasized, (0, (n_frames - 1) * hop + window - len(emphasized)))
    frames = sliding_window_view(padded, window)[::hop]
    power = np.abs(np.fft.rfft(frames * np.hanning(window), axis=1)) ** 2 / window
    frequencies = np.fft.rfftfreq(window, 1 / FS)
    mel = np.linspace(0, 1125 * np.log1p((FS / 2) / 700), FEATURE_CONFIG["mel_filters"] + 2)
    points = 700 * np.expm1(mel / 1125)
    filters = np.maximum(0, np.minimum(
        (frequencies[None, :] - points[:-2, None]) / (points[1:-1, None] - points[:-2, None]),
        (points[2:, None] - frequencies[None, :]) / (points[2:, None] - points[1:-1, None])))
    bank_energy = power @ filters.T
    log_energy = np.log(np.maximum(bank_energy, 1e-12 * np.max(bank_energy)))
    cepstra = dct(log_energy, type=2, axis=1, norm="ortho")[:, 1:FEATURE_CONFIG["mfcc_coefficients"] + 1]
    first_delta = temporal_delta(cepstra)
    second_delta = temporal_delta(first_delta)
    chosen = [cepstra[4:-4, 0], cepstra[4:-4, 8], second_delta[4:-4, 0]]
    return chosen


def mfcc_entropy_features(signal):
    results = [sample_entropy(x, FEATURE_CONFIG["entropy_m"], FEATURE_CONFIG["entropy_r_fraction"]) for x in mfcc_sequences(signal)]
    return [item[0] for item in results], [bool(np.isfinite(item[1])) for item in results]
