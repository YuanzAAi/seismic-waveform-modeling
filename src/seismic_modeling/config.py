"""Signal-processing constants and feature groups used by all experiments."""

import numpy as np

SEED = 42
FS = 200
FEATURE_CONFIG = {
    "lowpass_hz": 50, "butter_order": 5, "wavelet": "db4", "wavelet_level": 4,
    "emd_nbsym": 2, "emd_max_iteration": 1000,
    "entropy_m": 2, "entropy_r_fraction": 0.2,
    "edge_trim_fraction": 0.02, "if_envelope_floor_fraction": 0.01,
    "mfcc_window": 512, "mfcc_hop": 128, "mel_filters": 24, "mfcc_coefficients": 12,
    "mfcc_preemphasis": 0.97, "emd_signal_version": "1.10.0",
}
STAT_COLUMNS = ["mean", "std", "max_value", "min_value", "kurt", "skewness"]
IF_COLUMNS = [f"se_if_{i}" for i in range(1, 4)]
AE_COLUMNS = [f"se_ae_{i}" for i in range(1, 4)]
MFCC_COLUMNS = ["se_mfcc_c1", "se_mfcc_c9", "se_mfcc_ddc1"]
BAND_EDGES = np.array([0, 0.5, 2, 5, 10, 20, 50, 100])
SPECTRAL_COLUMNS = [f"power_{a:g}_{b:g}Hz" for a, b in zip(BAND_EDGES[:-1], BAND_EDGES[1:])]
SPECTRAL_COLUMNS += ["spectral_centroid_hz", "dominant_frequency_hz", "zero_crossing_rate"]

FEATURE_COLUMNS = STAT_COLUMNS + IF_COLUMNS + AE_COLUMNS + MFCC_COLUMNS + SPECTRAL_COLUMNS
FEATURE_GROUPS = {"General": STAT_COLUMNS, "MFCC": MFCC_COLUMNS, "HHT_IF": IF_COLUMNS, "HHT_AE": AE_COLUMNS,
                  "Spectrum": SPECTRAL_COLUMNS, "Combined": FEATURE_COLUMNS}
