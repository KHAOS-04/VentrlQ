"""SHAP explanation (briefer C.8). Same logic as the notebook's `shap_by_feature` / `explain_row`."""
import numpy as np
import pandas as pd
import shap
from sklearn.linear_model import LogisticRegression

from .model import ARTIFACTS, FEATURES, pipeline, to_frame

NOMINAL = {"cp", "restecg", "slope", "thal"}   # one-hot encoded in the pipeline

_prep = pipeline.named_steps["prep"]
_clf = pipeline.named_steps["model"]
_names = list(_prep.get_feature_names_out())


def _to_original(name: str) -> str:
    """'cat__cp_1.0' -> 'cp', 'num__age' -> 'age'."""
    name = name.split("__", 1)[1]
    base = name.rsplit("_", 1)[0]
    return base if base in NOMINAL else name


_groups = [_to_original(n) for n in _names]

# Background sample = the training data exported by the notebook (built ONCE at startup).
_background = _prep.transform(pd.read_csv(ARTIFACTS / "background_train.csv")[FEATURES])
if isinstance(_clf, LogisticRegression):
    _explainer = shap.LinearExplainer(_clf, shap.maskers.Independent(_background, max_samples=len(_background)))
else:
    _explainer = shap.TreeExplainer(_clf)


def _shap_by_feature(x: pd.DataFrame) -> pd.Series:
    sv = _explainer.shap_values(_prep.transform(x))
    if isinstance(sv, list):
        sv = sv[1]
    elif np.ndim(sv) == 3:
        sv = sv[:, :, 1]
    # Sum one-hot columns back into their original feature, e.g. cp_1..cp_4 -> cp
    return pd.DataFrame(sv, columns=_names).T.groupby(_groups).sum().T.iloc[0][FEATURES]


def top_contributions(record: dict, top: int = 5) -> list[dict]:
    contrib = _shap_by_feature(to_frame(record))
    best = contrib.abs().sort_values(ascending=False).index[:top]
    return [{"feature": f, "value": record[f], "contribution": float(contrib[f])} for f in best]
