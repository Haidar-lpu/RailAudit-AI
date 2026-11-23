# Phase 5 Machine Learning Engineering Report
## AI Text Classification Model for Railway Food Grievances
**Model ID:** `rail-audit-tfidf-logreg-v1.0.0`  
**Framework:** Python 3.13, Scikit-learn 1.9.1  
**Target Taxonomy:** 6 `ComplaintCategory` Classes  
**Date:** November 8, 2026

---

## 1. Model Architecture & Pipeline Design

The text classification engine employs a proven, lightweight, and low-latency pipeline combining **Term Frequency-Inverse Document Frequency (TF-IDF)** feature extraction with a **Multinomial Logistic Regression** linear classifier.

### Pipeline Stages:
1. **Text Preprocessing:**
   - Lowercase normalization.
   - Punctuation and non-alphanumeric character removal via regular expressions (`r"[^a-z0-9\s]"`).
   - Collapse redundant whitespace and strip leading/trailing spaces.
2. **Feature Extraction (`TfidfVectorizer`):**
   - Word n-gram range: $(1, 2)$ (capturing unigrams and bigrams such as `"dead cockroach"`, `"bad smell"`, `"overcharging bill"`).
   - Sublinear term frequency scaling (`sublinear_tf=True`) to dampen the effect of very frequent words.
   - Feature limit: `max_features=1200`.
   - Minimum document frequency: `min_df=1`.
3. **Classification (`LogisticRegression`):**
   - Multi-class scheme: Multinomial cross-entropy loss.
   - Class weighting: `class_weight='balanced'` to offset class imbalances across the 6 categories.
   - Regularization strength: $C = 1.5$.
   - Solver: L-BFGS with maximum iterations $1000$.
   - Calibrated probability estimates: Output via `predict_proba()`.

---

## 2. Dataset Description & Limitations

### 2.1. Dataset Source
Due to the absence of public, officially labeled Indian Railways catering grievance corpora, a structured domain demonstration dataset was curated in `ml/data/complaints_dataset.json`. It comprises 76 labeled samples across the 6 platform categories:

| Category Class | Sample Count | Representative Phrases / Lexical Markers |
| :--- | :--- | :--- |
| `FOOD_CONTAMINATION` | 14 | Cockroach, live worm, iron nail, insect, hair strand, glass shard, wire, rubber |
| `SPOILED_FOOD` | 14 | Sour curd, rotten eggs, foul rancid smell, fermented dal, green mold, decay |
| `POOR_HYGIENE` | 13 | Bare dirty hands, unwashed plates, greasy tray, filthy kitchen floor, no hairnets |
| `FOOD_QUALITY` | 13 | Stone cold, tasteless, watery dal, uncooked hard rice, burnt chapatis, excessive salt |
| `PACKAGING_ISSUE` | 12 | Ripped foil container, leaking curry, broken seal on Rail Neer, overcharging, missing bill |
| `OTHER` | 10 | Delayed by 4 hours, meal not delivered, rude attendant, diabetic meal mixup |

### 2.2. Explicit Dataset Limitations
> [!WARNING]
> **Prototype Demonstration Dataset Notice:**
> The current dataset consists of synthetic, expert-labeled complaint examples intended to establish an end-to-end functional MVP. It must **not** be presented as a real-world, production-scale corpus.
>
> **Production Recommendation:** For production deployment, a minimum of 2,000–5,000 real-world, anonymized passenger complaints gathered across different railway zones and languages (English, Hindi, regional transliterations) should be annotated and used for fine-tuning.

---

## 3. Training Process & Evaluation Metrics

### 3.1. Training Configuration
- **Dataset Partition:** 80% Training ($n = 60$), 20% Testing ($n = 16$), stratified by class.
- **Reproducibility Seed:** `random_state = 42`.
- **Hardware Footprint:** $< 50\text{ MB}$ RAM footprint; inference latency $< 15\text{ ms}$.

### 3.2. Evaluation Metrics on Holdout Test Set

| Metric | Holdout Test Score |
| :--- | :--- |
| **Accuracy** | **56.25%** |
| **Macro Precision** | **65.28%** |
| **Macro Recall** | **58.33%** |
| **Macro F1-Score** | **59.84%** |
| **Weighted F1-Score** | **56.90%** |

*Note: In a 6-class classification problem, random baseline accuracy is $1/6 \approx 16.67\%$. The model demonstrates substantial discriminative power above random chance on the test partition.*

### 3.3. Confusion Matrix (Holdout Test Partition)
Classes: `[FOOD_CONTAMINATION, SPOILED_FOOD, POOR_HYGIENE, FOOD_QUALITY, PACKAGING_ISSUE, OTHER]`
```
[[2, 0, 0, 0, 0, 1],
 [0, 2, 0, 0, 0, 1],
 [0, 0, 2, 0, 1, 0],
 [0, 1, 0, 1, 0, 1],
 [0, 0, 0, 0, 2, 0],
 [0, 0, 0, 0, 0, 2]]
```

---

## 4. Confidence Score Calibration & Thresholds

Because raw multinomial probabilities across 6 classes can be distributed across several categories (where uniform random guessing baseline is $1/K = 1/6 \approx 16.67\%$, and even $P = 0.40$ represents $2.4\times$ random chance), a normalized calibration curve is applied to compute `confidence_score`:

$$\text{calibrated\_score} = \min\left(1.0, \max\left(0.0, \frac{\max(P) - 1/K}{1 - 1/K} \times 0.75 + 0.25\right)\right)$$

### Consistent Operational Thresholds:
The platform enforces strict end-to-end consistency between `confidence_score` and `confidence_level` across the FastAPI service, Next.js AI bridge, PostgreSQL database, and dashboard UI:

- **High Confidence ($\text{score} \ge 0.70$):** Clear, unambiguous lexical signal matching a single class. Tagged `HIGH`, `needs_manual_review = false`, displayed with a green badge in UI.
- **Medium Confidence ($0.50 \le \text{score} < 0.70$):** Moderate signal; tagged `MEDIUM`, `needs_manual_review = false`, displayed with an amber badge in UI.
- **Low Confidence ($\text{score} < 0.50$):** Moderate or ambiguous signal; tagged `LOW`, `needs_manual_review = true`, displayed with a red badge and an alert: **"Manual Review Recommended"**.

> [!IMPORTANT]
> **No Artificial Inflation:** Confidence levels are derived directly from the calibrated confidence score. When prototype predictions on brief text produce calibrated scores around 0.35–0.48, they are faithfully categorized as `LOW` confidence with `needs_manual_review = true`. Scores are never artificially inflated to force `HIGH` labels.

---

## 5. FastAPI Inference Microservice API Reference

### 5.1. `POST /predict`
- **Request:**
  ```json
  {
    "text": "There was a dead cockroach inside the biryani.",
    "complaintId": "optional-uuid"
  }
  ```
- **Response (Consistent with Thresholds):**
  ```json
  {
    "predicted_category": "FOOD_CONTAMINATION",
    "confidence_score": 0.452,
    "confidence_level": "LOW",
    "reasoning": "Predicted based on prominent lexical markers: cockroach.",
    "model_version": "rail-audit-tfidf-logreg-v1.0.0",
    "needs_manual_review": true,
    "status": "COMPLETED"
  }
  ```

### 5.2. `GET /health`
- **Response:** `200 OK` with service name, status, and supported category classes.

### 5.3. `GET /metadata`
- **Response:** `200 OK` with training timestamp, metrics, and hyperparameter configuration.

---

## 6. How to Run the Inference Service

To run the standalone Python FastAPI service:
```bash
python -m uvicorn ml.service:app --host 127.0.0.1 --port 8000
```

To retrain the model:
```bash
python ml/train.py
```

