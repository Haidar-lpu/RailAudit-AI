"""
RailAudit AI — Machine Learning Model Training Pipeline
Model: Scikit-learn TF-IDF Vectorizer + Multinomial Logistic Regression
Categories: 6 ComplaintCategory Enums
Evaluation: Accuracy, Precision, Recall, F1-Score, Confusion Matrix
Artifacts: complaint_classifier_v1.joblib, model_metadata.json, evaluation_report.json
"""

import json
import os
import re
from datetime import datetime
import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    confusion_matrix,
)

MODEL_VERSION = "rail-audit-tfidf-logreg-v1.0.0"
CATEGORIES = [
    "FOOD_CONTAMINATION",
    "SPOILED_FOOD",
    "POOR_HYGIENE",
    "FOOD_QUALITY",
    "PACKAGING_ISSUE",
    "OTHER",
]

def clean_text(text: str) -> str:
    """Preprocesses raw passenger complaint text."""
    if not text or not isinstance(text, str):
        return ""
    text = text.lower()
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text

def train_model():
    print("================================================================")
    print(" RailAudit AI — Complaint Text Classifier Training Pipeline")
    print(f" Model Version: {MODEL_VERSION}")
    print("================================================================\n")

    base_dir = os.path.dirname(os.path.abspath(__file__))
    dataset_path = os.path.join(base_dir, "data", "complaints_dataset.json")
    models_dir = os.path.join(base_dir, "models")
    os.makedirs(models_dir, exist_ok=True)

    # 1. Load Dataset
    print(f"Loading dataset from: {dataset_path}")
    with open(dataset_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    texts = [clean_text(item["text"]) for item in data]
    labels = [item["category"] for item in data]

    print(f"Total dataset samples: {len(texts)}")
    for cat in CATEGORIES:
        count = sum(1 for c in labels if c == cat)
        print(f" - {cat}: {count} samples")

    # 2. Train / Test Split (Stratified 80/20)
    X_train, X_test, y_train, y_test = train_test_split(
        texts,
        labels,
        test_size=0.20,
        random_state=42,
        stratify=labels,
    )
    print(f"\nTrain set: {len(X_train)} samples | Test set: {len(X_test)} samples")

    # 3. Build Scikit-Learn Pipeline
    pipeline = Pipeline([
        (
            "tfidf",
            TfidfVectorizer(
                ngram_range=(1, 2),
                sublinear_tf=True,
                max_features=1200,
                min_df=1,
            ),
        ),
        (
            "clf",
            LogisticRegression(
                C=1.5,
                max_iter=1000,
                class_weight="balanced",
                random_state=42,
            ),
        ),
    ])

    # 4. Fit Model
    print("\nFitting TF-IDF Vectorizer and Logistic Regression Classifier...")
    pipeline.fit(X_train, y_train)

    # 5. Model Evaluation
    y_pred = pipeline.predict(X_test)

    acc = float(accuracy_score(y_test, y_pred))
    prec_macro = float(precision_score(y_test, y_pred, average="macro", zero_division=0))
    rec_macro = float(recall_score(y_test, y_pred, average="macro", zero_division=0))
    f1_macro = float(f1_score(y_test, y_pred, average="macro", zero_division=0))
    f1_weighted = float(f1_score(y_test, y_pred, average="weighted", zero_division=0))

    cm = confusion_matrix(y_test, y_pred, labels=CATEGORIES).tolist()
    clf_report = classification_report(y_test, y_pred, labels=CATEGORIES, output_dict=True, zero_division=0)

    print("\n---------------- Evaluation Metrics ----------------")
    print(f"Accuracy:         {acc * 100:.2f}%")
    print(f"Macro Precision:  {prec_macro * 100:.2f}%")
    print(f"Macro Recall:     {rec_macro * 100:.2f}%")
    print(f"Macro F1-Score:   {f1_macro * 100:.2f}%")
    print(f"Weighted F1-Score:{f1_weighted * 100:.2f}%")
    print("----------------------------------------------------")

    # 6. Save Model Artifacts
    model_save_path = os.path.join(models_dir, "complaint_classifier_v1.joblib")
    joblib.dump(pipeline, model_save_path)
    print(f"\nSaved model artifact to: {model_save_path}")

    # 7. Save Metadata & Evaluation Reports
    metadata = {
        "model_version": MODEL_VERSION,
        "algorithm": "TF-IDF + LogisticRegression (Multinomial)",
        "trained_at": datetime.utcnow().isoformat() + "Z",
        "dataset_size": len(texts),
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "classes": CATEGORIES,
        "metrics": {
            "accuracy": round(acc, 4),
            "macro_precision": round(prec_macro, 4),
            "macro_recall": round(rec_macro, 4),
            "macro_f1": round(f1_macro, 4),
            "weighted_f1": round(f1_weighted, 4),
        },
        "confidence_thresholds": {
            "high": 0.70,
            "medium": 0.50,
            "low": "<0.50 (manual review required)",
        },
    }

    metadata_path = os.path.join(models_dir, "model_metadata.json")
    with open(metadata_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    eval_report = {
        "model_version": MODEL_VERSION,
        "evaluated_at": datetime.utcnow().isoformat() + "Z",
        "confusion_matrix": cm,
        "classes": CATEGORIES,
        "classification_report": clf_report,
    }

    eval_path = os.path.join(models_dir, "evaluation_report.json")
    with open(eval_path, "w", encoding="utf-8") as f:
        json.dump(eval_report, f, indent=2)

    print(f"Saved metadata to: {metadata_path}")
    print(f"Saved evaluation report to: {eval_path}")
    print("\nTraining Pipeline Completed Successfully.")

if __name__ == "__main__":
    train_model()

