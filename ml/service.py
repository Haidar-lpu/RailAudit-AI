"""
RailAudit AI — Isolated FastAPI Inference Microservice
Provides low-latency HTTP inference endpoint for passenger complaint text classification.
"""

import json
import os
from typing import Optional
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from ml.inference import get_classifier, MODEL_VERSION, CATEGORIES

app = FastAPI(
    title="RailAudit AI — Complaint Text Classification Service",
    description="Microservice predicting railway food quality complaint categories using Scikit-Learn TF-IDF + Logistic Regression.",
    version="1.0.0",
)

class PredictRequest(BaseModel):
    text: str
    complaintId: Optional[str] = None

class PredictResponse(BaseModel):
    predicted_category: str
    confidence_score: float
    confidence_level: str
    reasoning: str
    model_version: str
    needs_manual_review: bool
    status: str

@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "railaudit-ai-inference",
        "model_version": MODEL_VERSION,
        "classes": CATEGORIES,
    }

@app.get("/metadata")
def get_metadata():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    metadata_path = os.path.join(base_dir, "models", "model_metadata.json")
    if os.path.exists(metadata_path):
        with open(metadata_path, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"model_version": MODEL_VERSION, "classes": CATEGORIES}

@app.post("/predict", response_model=PredictResponse)
def predict_category(payload: PredictRequest):
    try:
        classifier = get_classifier()
        result = classifier.predict(payload.text)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("ml.service:app", host="127.0.0.1", port=8000, reload=False)

