"""Request validation (briefer C.8). All 13 fields are required; codes are exactly the ones used in training."""
from typing import Literal

from pydantic import BaseModel, Field


class PredictRequest(BaseModel):
    age: int = Field(gt=0)
    sex: Literal[0, 1]
    cp: Literal[1, 2, 3, 4]
    trestbps: int = Field(gt=0)
    chol: int = Field(gt=0)
    fbs: Literal[0, 1]
    restecg: Literal[0, 1, 2]
    thalach: int = Field(gt=0)
    exang: Literal[0, 1]
    oldpeak: float = Field(ge=0)
    slope: Literal[1, 2, 3]
    ca: Literal[0, 1, 2, 3]
    thal: Literal[3, 6, 7]
