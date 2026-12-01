"""Input discovery and execution metadata shared by notebook and CLI."""

import os
import platform
from importlib import metadata
from pathlib import Path

from packaging.version import Version

from .config import FEATURE_CONFIG, FS, SEED


def resolve_data_dir():
    """Locate the directory containing event folders and the reservoir table."""
    configured = os.environ.get("SEISMIC_DATA_DIR")
    if configured:
        root = Path(configured).expanduser().resolve()
    else:
        kaggle_input = Path("/kaggle/input")
        candidates = sorted({path.parent.resolve() for path in kaggle_input.rglob("附件10.xls")
                             if (path.parent / "附件1").is_dir()}) if kaggle_input.is_dir() else []
        if len(candidates) != 1:
            raise FileNotFoundError(
                "Set SEISMIC_DATA_DIR to the directory containing 附件1 … 附件9 and 附件10.xls. "
                f"Kaggle input discovery found {len(candidates)} matching directories."
            )
        root = candidates[0]
    required = [root / f"附件{event}" for event in range(1, 10)] + [root / "附件10.xls"]
    missing = [path.name for path in required if not path.exists()]
    if missing:
        raise FileNotFoundError(f"Missing input under {root}: {', '.join(missing)}")
    return root


def resolve_output_dir():
    """Use an explicit output directory, or the platform's working directory."""
    configured = os.environ.get("SEISMIC_OUTPUT_DIR")
    if configured:
        root = Path(configured).expanduser().resolve()
    else:
        root = Path("/kaggle/working") if Path("/kaggle/working").is_dir() else Path.cwd() / "outputs"
    root.mkdir(parents=True, exist_ok=True)
    return root


def environment_info():
    """Record the actual numerical environment and check required APIs."""
    versions = {"python": platform.python_version()}
    for package in ["numpy", "scipy", "pandas", "scikit-learn", "EMD-signal", "PyWavelets",
                    "matplotlib", "joblib", "threadpoolctl", "packaging", "xlrd", "openpyxl",
                    "IPython", "nbformat", "nbclient", "nbconvert"]:
        versions[package] = metadata.version(package)
    if versions["EMD-signal"] != FEATURE_CONFIG["emd_signal_version"]:
        raise RuntimeError("Install EMD-signal==1.10.0 to reproduce the recorded decomposition.")
    if Version(versions["scikit-learn"]) < Version("1.6"):
        raise RuntimeError("scikit-learn >= 1.6 is required for shuffled GroupKFold.")
    return {"versions": versions, "seed": SEED, "fs_hz": FS, "compute": "CPU",
            "compute_reason": "小样本信号分解、熵计数和经典模型采用 CPU。"}
