"""
RailAudit AI — Text Classification Inference Engine
Loads trained pipeline and evaluates passenger complaint descriptions.
"""

import os
import re
import joblib
import numpy as np

MODEL_VERSION = "rail-audit-tfidf-logreg-v1.0.0"
CATEGORIES = [
    "FOOD_CONTAMINATION",
    "SPOILED_FOOD",
    "POOR_HYGIENE",
    "FOOD_QUALITY",
    "PACKAGING_ISSUE",
    "OTHER",
]

# Documented confidence thresholds (strictly applied to calibrated confidence score):
# HIGH: score >= 0.70
# MEDIUM: score >= 0.50 and score < 0.70
# LOW: score < 0.50 (flags needs_manual_review = True)
CONFIDENCE_THRESHOLDS = {
    "HIGH": 0.70,
    "MEDIUM": 0.50,
}

# Domain keywords for transparent reasoning generation
KEYWORD_ASSOCIATIONS = {
    "FOOD_CONTAMINATION": ["cockroach", "worm", "insect", "nail", "hair", "stone", "glass", "rubber", "fly", "wire", "staple"],
    "SPOILED_FOOD": ["sour", "smell", "rotten", "spoiled", "fermented", "mold", "fungus", "expired", "decay", "bad", "rancid"],
    "POOR_HYGIENE": ["dirty", "gloves", "unwashed", "filthy", "stains", "toilets", "tray", "hairnet", "uniform", "hands", "cutlery"],
    "FOOD_QUALITY": ["tasteless", "watery", "cold", "raw", "burnt", "salt", "oily", "quality", "undercooked", "spices", "hard"],
    "PACKAGING_ISSUE": ["seal", "broken", "spilled", "leaked", "overcharging", "bill", "mrp", "receipt", "casserole", "foil"],
    "OTHER": ["late", "delayed", "diabetic", "rude", "misbehaved", "delivered", "ticket", "manager", "staff"],
}

class ComplaintClassifier:
    def __init__(self, model_path: str = None):
        if model_path is None:
            base_dir = os.path.dirname(os.path.abspath(__file__))
            model_path = os.path.join(base_dir, "models", "complaint_classifier_v1.joblib")

        self.model_path = model_path
        self.pipeline = None
        self._load_model()

    def _load_model(self):
        if not os.path.exists(self.model_path):
            raise FileNotFoundError(f"Model artifact not found at {self.model_path}")
        self.pipeline = joblib.load(self.model_path)

    @staticmethod
    def clean_text(text: str) -> str:
        if not text or not isinstance(text, str):
            return ""
        text = text.lower()
        text = re.sub(r"[^a-z0-9\s]", " ", text)
        text = re.sub(r"\s+", " ", text).strip()
        return text

    def predict(self, text: str) -> dict:
        """
        Classifies passenger complaint text into one of 6 categories.
        Returns prediction, calibrated confidence score, and explainable reasoning.
        """
        cleaned = self.clean_text(text)

        # Handle empty or invalid text
        if not cleaned or len(cleaned) < 5:
            return {
                "predicted_category": "OTHER",
                "confidence_score": 0.0,
                "confidence_level": "LOW",
                "reasoning": "Complaint text is insufficient or empty for automated AI analysis.",
                "model_version": MODEL_VERSION,
                "needs_manual_review": True,
                "status": "MANUAL_REVIEW",
            }

        # Predict probability across all 6 classes
        proba = self.pipeline.predict_proba([cleaned])[0]
        classes = self.pipeline.classes_

        top_idx = int(np.argmax(proba))
        predicted_category = str(classes[top_idx])
        raw_prob = float(proba[top_idx])

        # Calibrate confidence score relative to 6-class multinomial scale (baseline = 1/6 = 0.1667)
        baseline = 1.0 / len(classes)
        calibrated_score = min(1.0, max(0.0, (raw_prob - baseline) / (1.0 - baseline) * 0.75 + 0.25))
        calibrated_score = round(calibrated_score, 4)

        # Apply documented thresholds consistently on calibrated score:
        # HIGH: score >= 0.70
        # MEDIUM: score >= 0.50 and < 0.70
        # LOW: score < 0.50 (flags needs_manual_review = True)
        if calibrated_score >= CONFIDENCE_THRESHOLDS["HIGH"]:
            confidence_level = "HIGH"
            needs_manual_review = False
        elif calibrated_score >= CONFIDENCE_THRESHOLDS["MEDIUM"]:
            confidence_level = "MEDIUM"
            needs_manual_review = False
        else:
            confidence_level = "LOW"
            needs_manual_review = True

        # Generate explainable reasoning by identifying matching domain keywords
        matched_keywords = []
        target_keywords = KEYWORD_ASSOCIATIONS.get(predicted_category, [])
        for kw in target_keywords:
            if kw in cleaned:
                matched_keywords.append(kw)

        if matched_keywords:
            reasoning = f"Predicted based on prominent lexical markers: {', '.join(matched_keywords[:4])}."
        else:
            reasoning = f"Predicted via semantic n-gram TF-IDF matching against the {predicted_category.lower().replace('_', ' ')} profile."

        return {
            "predicted_category": predicted_category,
            "confidence_score": round(calibrated_score, 4),
            "confidence_level": confidence_level,
            "reasoning": reasoning,
            "model_version": MODEL_VERSION,
            "needs_manual_review": needs_manual_review,
            "status": "COMPLETED",
        }

_classifier_instance = None

def get_classifier():
    global _classifier_instance
    if _classifier_instance is None:
        _classifier_instance = ComplaintClassifier()
    return _classifier_instance
