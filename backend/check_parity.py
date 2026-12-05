"""Phase 1 check (briefer): the API must return the same class and score as the notebook for the 3 sample records.
Run from backend/ :   pip install httpx   then   python check_parity.py
"""
import json
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import app

card = json.loads((Path(__file__).resolve().parent.parent / "frontend/src/data/model_card.json").read_text())
client = TestClient(app)

assert client.get("/health").json() == {"status": "ok"}
for s in card["samples"]:
    r = client.post("/predict", json=s["values"])
    assert r.status_code == 200, r.text
    body = r.json()
    assert len(body["explanation"]) == 5
    assert abs(body["probability"] - s["score"]) < 1e-6, (body["probability"], s["score"])
    assert body["prediction"] == s["predicted"]
    print(f"sample {s['id']}: OK  class={body['prediction']} score={body['probability']:.4f} top={body['explanation'][0]['feature']}")

bad = client.post("/predict", json={**card["samples"][0]["values"], "chol": 0, "cp": 9}).json()
print("422 body:", bad)
print("All checks passed.")
