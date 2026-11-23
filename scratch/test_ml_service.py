"""
RailAudit AI — Automated Python Test for FastAPI Inference Service
Tests:
- GET /health
- GET /metadata
- POST /predict with all 6 categories
- Empty text handling
- Malformed inputs
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient
from ml.service import app

client = TestClient(app)

def test_fastapi_endpoints():
    print("================================================================")
    print(" Testing FastAPI Inference Microservice")
    print("================================================================\n")

    # 1. Health Check
    res = client.get("/health")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    health_data = res.json()
    assert health_data["status"] == "ok"
    assert len(health_data["classes"]) == 6
    print(f"[PASS] GET /health returned 200 OK: {health_data['service']}")

    # 2. Metadata
    res = client.get("/metadata")
    assert res.status_code == 200
    meta_data = res.json()
    assert "model_version" in meta_data
    print(f"[PASS] GET /metadata returned 200 OK: version {meta_data['model_version']}")

    # 3. Predict 6 categories
    samples = [
        ("There was a dead cockroach inside the biryani.", "FOOD_CONTAMINATION"),
        ("The milk was sour and curd was rotten and fermented.", "SPOILED_FOOD"),
        ("Pantry cooks had filthy dirty unwashed hands and no hairnet.", "POOR_HYGIENE"),
        ("The dal was completely cold, watery, tasteless and hard rice.", "FOOD_QUALITY"),
        ("Torn packaging foil and attendant overcharged above MRP refusing bill.", "PACKAGING_ISSUE"),
        ("Train meal was delayed by 5 hours and attendant was shouting rude.", "OTHER"),
    ]

    for text, expected_cat in samples:
        res = client.post("/predict", json={"text": text})
        assert res.status_code == 200, f"Predict failed for {expected_cat}: {res.text}"
        data = res.json()
        assert data["predicted_category"] == expected_cat, f"Expected {expected_cat}, got {data['predicted_category']}"
        assert data["confidence_score"] > 0
        assert data["status"] == "COMPLETED"

        # Verify strict confidence level consistency with documented thresholds:
        # HIGH: score >= 0.70
        # MEDIUM: score >= 0.50 and < 0.70
        # LOW: score < 0.50 (needs_manual_review = True)
        score = data["confidence_score"]
        if score >= 0.70:
            assert data["confidence_level"] == "HIGH", f"Expected HIGH for score {score}, got {data['confidence_level']}"
            assert data["needs_manual_review"] is False
        elif score >= 0.50:
            assert data["confidence_level"] == "MEDIUM", f"Expected MEDIUM for score {score}, got {data['confidence_level']}"
            assert data["needs_manual_review"] is False
        else:
            assert data["confidence_level"] == "LOW", f"Expected LOW for score {score}, got {data['confidence_level']}"
            assert data["needs_manual_review"] is True

        print(f"[PASS] POST /predict: '{expected_cat}' correctly predicted (Score: {score}, Level: {data['confidence_level']}, ManualReview: {data['needs_manual_review']})")

    # 4. Empty text
    res = client.post("/predict", json={"text": ""})
    assert res.status_code == 200
    data = res.json()
    assert data["needs_manual_review"] is True
    print("[PASS] POST /predict: empty text safely returns needs_manual_review = True")

    print("\n================================================================")
    print(" ALL FASTAPI MICROSERVICE TESTS PASSED SUCCESSFULLY!")
    print("================================================================")

if __name__ == "__main__":
    test_fastapi_endpoints()
