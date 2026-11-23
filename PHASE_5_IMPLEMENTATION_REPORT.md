# Phase 5 Implementation Report
## AI-Powered Passenger Complaint Text Classification
**Project:** RailAudit AI — Railway Food Quality Audit Platform  
**Phase:** Phase 5  
**Date:** November 8, 2026  
**Status:** **COMPLETED & VERIFIED**

---

## 1. Executive Summary

Phase 5 introduces the **AI-Powered Complaint Text Classification** subsystem into the **RailAudit AI** platform. The system automatically inspects unstructured passenger narrative descriptions and categorizes them into one of the 6 platform standard categories (`FOOD_CONTAMINATION`, `SPOILED_FOOD`, `POOR_HYGIENE`, `FOOD_QUALITY`, `PACKAGING_ISSUE`, `OTHER`).

### Key Architecture Decisions & Safeguards:
1. **Strict Immutability Guarantee:** The passenger's authentic selection (`Complaint.category`) is strictly preserved as an immutable baseline and is **never** overwritten by AI predictions.
2. **Dedicated AI Metadata Persistence:** AI predictions are stored in separate dedicated fields: `aiPredictedCategory`, `aiConfidenceScore`, `aiClassificationReasoning`, `aiModelVersion`, `aiClassifiedAt`, and `aiClassificationStatus`.
3. **Resilient Zero-Downtime Fallback:** A dual-layer inference pipeline (isolated Python FastAPI microservice + embedded Node.js fallback heuristic) guarantees that an unavailable or slow AI service will **never** cause a complaint submission to fail.
4. **Configurable Confidence Tiers & Manual Review Flag:** Automatically flags low-confidence predictions ($< 50\%$) for human auditor review, alerting administrative personnel of potential ambiguity or category mismatches.
5. **No Status Side Effects:** AI classification is purely advisory and diagnostic; it never automatically resolves, rejects, or transitions complaint statuses.

---

## 2. Inventory of Changes

### 2.1. Files Created
| File Path | Description |
| :--- | :--- |
| `ml/data/complaints_dataset.json` | Labeled demonstration dataset covering realistic grievances across all 6 categories. |
| `ml/train.py` | Reproducible Python training script utilizing Scikit-learn TF-IDF Vectorization and Multinomial Logistic Regression with stratified split and performance reporting. |
| `ml/inference.py` | Standalone Python inference module with text preprocessing, probability calibration, keyword extraction for explainability, and confidence thresholding. |
| `ml/service.py` | Isolated FastAPI microservice exposing `/predict`, `/health`, and `/metadata` endpoints. |
| `ml/models/complaint_classifier_v1.joblib` | Serialized Scikit-learn model artifact. |
| `ml/models/model_metadata.json` | Model architecture, version tracking, and threshold metadata. |
| `ml/models/evaluation_report.json` | Detailed confusion matrix and per-class precision/recall/F1 metrics. |
| `src/services/ai/classifier.js` | Resilient Next.js AI bridge service calling FastAPI with timeout and seamless local fallback. |
| `src/app/api/complaints/[id]/classify/route.js` | Administrative Next.js Route Handler (`POST`) for authorized on-demand reclassification. |
| `src/components/dashboard/AiClassificationCard.jsx` | Dedicated UI component visually separating passenger input from AI output, confidence tiers, and explainability notes. |
| `scratch/test_phase5_ai.js` | 34-assertion automated Node.js test suite for Phase 5 AI functionality & fallback. |
| `scratch/test_fastapi_integration.js` | 18-assertion live FastAPI microservice integration test over real HTTP with DB persistence. |
| `scratch/test_ml_service.py` | Automated Python TestClient suite verifying FastAPI microservice endpoints and thresholds. |
| `PHASE_5_IMPLEMENTATION_REPORT.md` | This architectural report. |
| `PHASE_5_AI_MODEL_REPORT.md` | Detailed machine learning engineering report. |
| `PHASE_5_TEST_REPORT.md` | Comprehensive testing verification report. |

### 2.2. Files Modified
| File Path | Modifications Made |
| :--- | :--- |
| `prisma/schema.prisma` | Added `aiModelVersion String?`, `aiClassifiedAt DateTime?`, and `aiClassificationStatus String? @default("PENDING")` to `Complaint`. |
| `prisma/migrations/20261108142212_add_ai_metadata_fields/` | Applied migration `20261108142212_add_ai_metadata_fields` to PostgreSQL. |
| `src/services/db/complaints.js` | Integrated non-blocking AI classification during complaint creation and added `reclassifyComplaint()`. |
| `src/app/(passenger)/passenger/complaints/[id]/page.js` | Embedded `AiClassificationCard` displaying passenger category vs AI output. |
| `src/components/dashboard/ComplaintTable.jsx` | Embedded `AiClassificationCard` in complaint detail modal for Admin & Auditor inspection. |

---

## 3. Database Schema Migration

```sql
-- Migration: 20261108142212_add_ai_metadata_fields
ALTER TABLE "complaints" ADD COLUMN "aiModelVersion" TEXT;
ALTER TABLE "complaints" ADD COLUMN "aiClassifiedAt" TIMESTAMP(3);
ALTER TABLE "complaints" ADD COLUMN "aiClassificationStatus" TEXT DEFAULT 'PENDING';
```

All existing Phase 2, 3, and 4 records in PostgreSQL remained completely untouched and valid.

---

## 4. End-to-End Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Passenger
    participant App as Next.js Route Handler (/api/complaints)
    participant DB as PostgreSQL (Prisma)
    participant AI as AI Bridge (classifier.js)
    participant FastAPI as Python ML Microservice (service.py)

    Passenger->>App: Submits Complaint (Form + Photos)
    App->>DB: Atomically persist Complaint, Images, and Status History
    DB-->>App: Saved Complaint (status: SUBMITTED)

    Note over App,FastAPI: Async Non-Blocking AI Classification
    App->>AI: classifyComplaintText(description, id)
    alt FastAPI Microservice Online
        AI->>FastAPI: POST /predict {"text": description}
        FastAPI-->>AI: {predicted_category, confidence_score, reasoning}
    else FastAPI Offline / Timeout
        AI->>AI: Execute Local Resilient Fallback Engine
    end
    AI-->>App: Prediction Result

    App->>DB: UPDATE complaints SET aiPredictedCategory, aiConfidenceScore, ...
    Note over DB: Complaint.category remains strictly untouched!
    App-->>Passenger: 201 Created (Reference #CMP-YYYY-XXXXX)
```

---

## 5. Security & Access Control

1. **Role Guarding on Manual Reclassification:** `POST /api/complaints/[id]/classify` enforces `user.role === 'ADMIN' || user.role === 'AUDITOR'`. Passengers attempting to trigger reclassification receive HTTP 403 Forbidden.
2. **Passenger Privacy Isolation:** Passengers cannot query or view another passenger's complaint or its AI predictions (`getPassengerComplaintById` checks `submittedById === user.id`).
3. **No Secret Leaks:** Model paths, Python virtual environments, and server configurations are kept server-side and never sent to browser clients.

---

## 6. Confidence Scoring Harmonization & Live Integration

Following independent architectural review, Phase 5 underwent rigorous final calibration to ensure mathematical and operational consistency:

1. **Threshold Harmonization:**
   - Evaluated directly on the calibrated confidence score:
     - **HIGH:** `score >= 0.70` (no manual review needed)
     - **MEDIUM:** `0.50 <= score < 0.70` (no manual review needed)
     - **LOW:** `score < 0.50` (`needs_manual_review = true` flagged)
   - Synchronized across FastAPI (`ml/inference.py`), the Next.js AI bridge (`src/services/ai/classifier.js`), database records, and the UI component (`AiClassificationCard.jsx`).
   - Strict principle: No artificial inflation of confidence scores to force `HIGH` labels. Realistic prototype scores (0.35–0.48) are transparently categorized as `LOW` confidence with manual review flags.

2. **Live FastAPI Integration Verification:**
   - Implemented `scratch/test_fastapi_integration.js` executing live HTTP requests to uvicorn on `127.0.0.1:8000`.
   - Verified that live inference responses populate PostgreSQL with `aiModelVersion = "rail-audit-tfidf-logreg-v1.0.0"`, confirming real microservice execution.
   - Verified that the passenger-selected category `Complaint.category` remains strictly intact as an immutable baseline.
   - Kept offline fallback testing as an independent automated suite (`scratch/test_phase5_ai.js`).


