"""VentrIQ API: GET /health, POST /predict (briefer C.7)."""
import logging
import os

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import explain, model
from .schemas import PredictRequest

log = logging.getLogger("ventriq")
app = FastAPI(title="VentrIQ API")

# Only the Vercel site and local dev may call the API. Set ALLOWED_ORIGINS on Render, e.g.
#   ALLOWED_ORIGINS=https://your-project.vercel.app
origins = ["http://localhost:5173"] + [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET", "POST"], allow_headers=["Content-Type"])

_MESSAGES = {
    "missing": "This field is required.",
    "greater_than": "Value must be greater than 0.",
    "greater_than_equal": "Value must be 0 or more.",
    "literal_error": "Value is not one of the allowed options.",
    "int_parsing": "Value must be a whole number.",
    "int_from_float": "Value must be a whole number.",
    "float_parsing": "Value must be a number.",
}


@app.exception_handler(RequestValidationError)
async def validation_handler(_: Request, exc: RequestValidationError):
    errors = []
    for e in exc.errors():
        field = str(e["loc"][-1]) if e["loc"] and e["loc"][-1] in model.FEATURES else None
        errors.append({"field": field, "message": _MESSAGES.get(e["type"], "Value is not valid.")})
    return JSONResponse(status_code=422, content={"errors": errors})


@app.exception_handler(Exception)
async def server_error_handler(_: Request, exc: Exception):
    log.exception("Unexpected error", exc_info=exc)   # full trace stays in the server log only
    return JSONResponse(status_code=500, content={"errors": [{"field": None, "message": "Prediction service error."}]})


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/predict")
def predict(req: PredictRequest):
    record = req.model_dump()
    prediction, probability = model.predict(record)
    return {
        "prediction": prediction,
        "prediction_label": model.LABELS[prediction],
        "probability": probability,
        "model_name": model.MODEL_NAME,
        "explanation": explain.top_contributions(record, top=5),
    }
