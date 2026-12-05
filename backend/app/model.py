"""Loads the fitted pipeline once at startup and runs inference (briefer C.8)."""
import json
import warnings
from pathlib import Path

import joblib
import pandas as pd
import sklearn

ARTIFACTS = Path(__file__).resolve().parent.parent / "artifacts"

# The pipeline already contains imputation, one-hot encoding, scaling and the model.
pipeline = joblib.load(ARTIFACTS / "pipeline.joblib")
meta = json.loads((ARTIFACTS / "model_meta.json").read_text())

FEATURES: list[str] = meta["features"]      # the 13 columns, in training order
MODEL_NAME: str = meta["model_name"]        # same string as "selected_model" in model_card.json

if meta["sklearn_version"] != sklearn.__version__:
    warnings.warn(
        f"pipeline.joblib was saved with scikit-learn {meta['sklearn_version']} but this server runs "
        f"{sklearn.__version__}. Pin the same version in requirements.txt.")

LABELS = {
    0: "No angiographic heart disease recorded",
    1: "Angiographic heart disease recorded",
}


def to_frame(record: dict) -> pd.DataFrame:
    """One-row DataFrame with the 13 columns in training order. Nothing is recoded or clamped."""
    return pd.DataFrame([record], columns=FEATURES)


def predict(record: dict) -> tuple[int, float]:
    x = to_frame(record)
    return int(pipeline.predict(x)[0]), float(pipeline.predict_proba(x)[0, 1])
