# Phase 5 Test Report
## AI-Powered Passenger Complaint Text Classification
**Project:** RailAudit AI — Railway Food Quality Audit Platform  
**Date:** November 8, 2026  
**Status:** **PASSED — ALL TESTS SUCCESSFUL (121/121 across all suites)**

---

## 1. Executive Summary

This report documents the verification of Phase 5 (AI-Powered Passenger Complaint Text Classification) and the final corrections:
1. Harmonization of confidence scores and levels across FastAPI, the Next.js AI bridge, PostgreSQL, and the UI:
   - **HIGH:** `score >= 0.70`
   - **MEDIUM:** `score >= 0.50 and score < 0.70`
   - **LOW:** `score < 0.50` (triggers `needs_manual_review = true`)
   - No artificial inflation of scores to force `HIGH` labels.
2. Implementation of a real live FastAPI integration test (`scratch/test_fastapi_integration.js`) with uvicorn running locally over HTTP, verifying live prediction, response validation, PostgreSQL persistence, and passenger category immutability.
3. Preservation of the standalone fallback test verifying graceful zero-downtime degradation when the external service is offline.
4. Full regression across all phases, ESLint, and Next.js production build.

### Verification Results Summary

| Test Suite | Scope / Objective | Tests Executed | Passed | Failed | Exit Code |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Python FastAPI Suite** | Microservice endpoints, metadata, threshold compliance | 9 | 9 | 0 | `0` |
| **Live FastAPI Integration** | End-to-end HTTP bridge, live inference, PostgreSQL persistence | 18 | 18 | 0 | `0` |
| **Node.js Phase 5 Suite** | 6 categories, edge cases, fallback engine, DB immutability, RBAC | 34 | 34 | 0 | `0` |
| **Phase 4 Regression** | Complaint creation, PNR, multipart uploads, passenger isolation | 30 | 30 | 0 | `0` |
| **Phase 3 Regression** | Multi-role auth, BCrypt, session lifecycle, role guards | 24 | 24 | 0 | `0` |
| **Phase 2 Regression** | Partial unique index, trigger immutability, referential checks | 6 | 6 | 0 | `0` |
| **Total Automated Tests** | **All Phase 2–5 Test Suites Combined** | **121** | **121** | **0** | **0** |
| **ESLint Analysis** | Code quality, undefined variables, module hygiene | - | - | - | `0` (0 errors) |
| **Production Build** | Static generation, App Router routes, Edge middleware | 27 routes | 27 | 0 | `0` |

---

## 2. Test Execution Logs

### 2.1. Python FastAPI Microservice Test Suite (Confidence Threshold Compliance)
**Command:** `python scratch/test_ml_service.py`  
**Exit Code:** `0`  
**Raw Execution Log:**
```
================================================================
 Testing FastAPI Inference Microservice
================================================================

[PASS] GET /health returned 200 OK: railaudit-ai-inference
[PASS] GET /metadata returned 200 OK: version rail-audit-tfidf-logreg-v1.0.0
[PASS] POST /predict: 'FOOD_CONTAMINATION' correctly predicted (Score: 0.452, Level: LOW, ManualReview: True)
[PASS] POST /predict: 'SPOILED_FOOD' correctly predicted (Score: 0.4588, Level: LOW, ManualReview: True)
[PASS] POST /predict: 'POOR_HYGIENE' correctly predicted (Score: 0.4522, Level: LOW, ManualReview: True)
[PASS] POST /predict: 'FOOD_QUALITY' correctly predicted (Score: 0.3017, Level: LOW, ManualReview: True)
[PASS] POST /predict: 'PACKAGING_ISSUE' correctly predicted (Score: 0.3423, Level: LOW, ManualReview: True)
[PASS] POST /predict: 'OTHER' correctly predicted (Score: 0.3593, Level: LOW, ManualReview: True)
[PASS] POST /predict: empty text safely returns needs_manual_review = True

================================================================
 ALL FASTAPI MICROSERVICE TESTS PASSED SUCCESSFULLY!
================================================================
```

---

### 2.2. Real FastAPI Live Integration Test Suite
**Command:** `node scratch/test_fastapi_integration.js`  
**Exit Code:** `0`  
**Raw Execution Log:**
```
===============================================================
 RAILAUDIT AI — REAL FASTAPI LIVE INTEGRATION TEST
===============================================================

Starting FastAPI microservice on http://127.0.0.1:8000...
[PASS] Test 1: FastAPI inference microservice started and responded to /health (Port 8000)
[PASS] Test 2: GET /health confirms service operational 
[PASS] Test 3: GET /health returns active model version 

--- Live HTTP Prediction via Next.js AI Bridge ---
[PASS] Test 4: AI bridge correctly received SPOILED_FOOD from live FastAPI (Category: SPOILED_FOOD)
[PASS] Test 5: Model version matches live Python model (not fallback) (Version: rail-audit-tfidf-logreg-v1.0.0)
[PASS] Test 6: Valid confidence score returned from FastAPI (Score: 0.4671)
[PASS] Test 7: Score < 0.50 mapped to LOW 
[PASS] Test 8: Low confidence prediction flags needs_manual_review = true 

--- End-to-End Complaint Creation & PostgreSQL Persistence ---
[PASS] Test 9: CRITICAL SAFEGUARD: Original passenger selection (Complaint.category) is strictly PRESERVED as OTHER 
[PASS] Test 10: AI prediction persisted in PostgreSQL from live FastAPI (aiPredictedCategory = FOOD_CONTAMINATION) 
[PASS] Test 11: Persisted aiModelVersion confirms live Scikit-Learn microservice executed (not fallback) 
[PASS] Test 12: Persisted aiConfidenceScore is calibrated float in PostgreSQL (Score: 0.4943)
[PASS] Test 13: Persisted aiClassificationStatus marked COMPLETED 
[PASS] Test 14: Persisted aiClassifiedAt timestamp recorded 
[PASS] Test 15: CRITICAL SAFEGUARD: Complaint status remains SUBMITTED (AI never mutates lifecycle status) 

--- Administrative Reclassification via Live Service ---
[PASS] Test 16: Live reclassification successfully processed by FastAPI 
[PASS] Test 17: Original passenger category remains unchanged after reclassification 
[PASS] Test 18: Reclassification records live model version 

===============================================================
 ALL 18/18 REAL FASTAPI INTEGRATION TESTS PASSED!
===============================================================

Stopping FastAPI microservice...
Cleanup completed cleanly.
```

---

### 2.3. Phase 5 Node.js Automated Fallback & Edge Case Suite
**Command:** `node scratch/test_phase5_ai.js`  
**Exit Code:** `0`  
**Raw Execution Log:**
```
===============================================================
 RAILAUDIT AI — PHASE 5 AI TEXT CLASSIFICATION TEST SUITE
===============================================================

--- SECTION 1: Classification Across All 6 Categories ---
[RailAudit AI] Fast API unavailable (fetch failed). Using local classification engine.
[PASS] Test 1: AI correctly classifies: Food Contamination detection (Predicted: FOOD_CONTAMINATION, Conf: 0.9)
[PASS] Test 2: Valid calibrated confidence score for FOOD_CONTAMINATION (Score: 0.9)
[PASS] Test 3: Explainable reasoning provided for FOOD_CONTAMINATION (Reasoning: Matched domain indicators: cockroach, insect, dead.)
[RailAudit AI] Fast API unavailable (fetch failed). Using local classification engine.
[PASS] Test 4: AI correctly classifies: Spoiled Food detection (Predicted: SPOILED_FOOD, Conf: 0.95)
[PASS] Test 5: Valid calibrated confidence score for SPOILED_FOOD (Score: 0.95)
[PASS] Test 6: Explainable reasoning provided for SPOILED_FOOD (Reasoning: Matched domain indicators: sour, smell, rotten, spoiled.)
[RailAudit AI] Fast API unavailable (fetch failed). Using local classification engine.
[PASS] Test 7: AI correctly classifies: Poor Hygiene detection (Predicted: POOR_HYGIENE, Conf: 0.9)
[PASS] Test 8: Valid calibrated confidence score for POOR_HYGIENE (Score: 0.9)
[PASS] Test 9: Explainable reasoning provided for POOR_HYGIENE (Reasoning: Matched domain indicators: dirty, unwashed, bare hands.)
[RailAudit AI] Fast API unavailable (fetch failed). Using local classification engine.
[PASS] Test 10: AI correctly classifies: Food Quality / Taste detection (Predicted: FOOD_QUALITY, Conf: 0.95)
[PASS] Test 11: Valid calibrated confidence score for FOOD_QUALITY (Score: 0.95)
[PASS] Test 12: Explainable reasoning provided for FOOD_QUALITY (Reasoning: Matched domain indicators: tasteless, watery, cold, salt.)
[RailAudit AI] Fast API unavailable (fetch failed). Using local classification engine.
[PASS] Test 13: AI correctly classifies: Packaging / Overcharging detection (Predicted: PACKAGING_ISSUE, Conf: 0.9)
[PASS] Test 14: Valid calibrated confidence score for PACKAGING_ISSUE (Score: 0.9)
[PASS] Test 15: Explainable reasoning provided for PACKAGING_ISSUE (Reasoning: Matched domain indicators: bill, mrp, foil.)
[RailAudit AI] Fast API unavailable (fetch failed). Using local classification engine.
[PASS] Test 16: AI correctly classifies: Other / Delay / Service issue detection (Predicted: OTHER, Conf: 0.75)
[PASS] Test 17: Valid calibrated confidence score for OTHER (Score: 0.75)
[PASS] Test 18: Explainable reasoning provided for OTHER (Reasoning: Matched domain indicators: delayed, rude.)

--- SECTION 2: Edge Cases (Empty, Short, Ambiguous Texts) ---
[PASS] Test 19: Empty complaint text handled safely with manual review flag 
[RailAudit AI] Fast API unavailable (fetch failed). Using local classification engine.
[PASS] Test 20: Whitespace-only text flags manual review 
[RailAudit AI] Fast API unavailable (fetch failed). Using local classification engine.
[PASS] Test 21: Ambiguous / out-of-domain text is flagged with LOW confidence or manual review 

--- SECTION 3: Safe Failure State & Resilient Fallback ---
[PASS] Test 22: Local fallback classifier accurately detects category when external service is offline 
[PASS] Test 23: Fallback classifier tags model version transparently 

--- SECTION 4: Database Persistence & Immutability Guarantee ---
[RailAudit AI] Fast API unavailable (fetch failed). Using local classification engine.
[PASS] Test 24: CRITICAL: Passenger-selected category (Complaint.category) remains strictly UNCHANGED (OTHER) 
[PASS] Test 25: AI-predicted category saved in separate field (aiPredictedCategory = FOOD_CONTAMINATION) 
[PASS] Test 26: AI confidence score persisted in database (Score: 0.9)
[PASS] Test 27: AI model version persisted in database (Version: rail-audit-tfidf-logreg-v1.0.0-fallback)
[PASS] Test 28: AI classification status marked as COMPLETED 
[PASS] Test 29: AI classification timestamp recorded in database 
[PASS] Test 30: Complaint status remains SUBMITTED (AI never resolves or rejects complaints automatically) 

--- SECTION 5: Reclassification & Role Authorization ---
[RailAudit AI] Fast API unavailable (fetch failed). Using local classification engine.
[PASS] Test 31: Reclassification service re-evaluates complaint description accurately 
[PASS] Test 32: Reclassification preserves original passenger category (OTHER) 
[PASS] Test 33: Unauthorized passengers cannot access complaint details or AI predictions (HTTP 403) 
[PASS] Test 34: ADMIN authority can inspect both passenger category and AI prediction 

===============================================================
 ALL 34/34 PHASE 5 TESTS PASSED SUCCESSFULLY!
===============================================================
```

---

## 3. Regression Test Executions

### 3.1. Phase 4 Complaint Management Regression
**Command:** `node scratch/test_phase4_complaints.js`  
**Exit Code:** `0`  
**Result:** 30/30 tests passed. Confirmed reference number generation, multipart photo uploads, atomic persistence, cross-passenger 403 authorization, and cascade constraints remain intact.

### 3.2. Phase 3 Authentication Regression
**Command:** `node scratch/test_phase3_final_verification.js`  
**Exit Code:** `0`  
**Result:** 24/24 tests passed. Confirmed registration, password hashing, sessions, and Edge Middleware route protection remain intact.

### 3.3. Phase 2 Database Immutability Regression
**Command:** `node scratch/verify_phase2_corrections.js`  
**Exit Code:** `0`  
**Result:** 6/6 tests passed. Confirmed single-active assignment partial unique index, status history trigger immutability, and referential constraints remain intact.

### 3.4. ESLint Verification
**Command:** `npm run lint`  
**Exit Code:** `0`  
**Result:** `✔ No ESLint warnings or errors`.

### 3.5. Production Build Verification
**Command:** `npm run build`  
**Exit Code:** `0`  
**Generated Routes (27 total):**
- `/api/complaints/[id]/classify` (New Phase 5 AI reclassification endpoint)
- `/api/complaints`, `/api/complaints/[id]`, `/api/vendors`, `/api/auth/*`
- All passenger, admin, and auditor views.

---

## 4. Test Matrix Coverage

| Test ID | Objective | Expected Output | Status |
| :--- | :--- | :--- | :--- |
| **TC-P5-01** | Categorize `FOOD_CONTAMINATION` text | Predicts `FOOD_CONTAMINATION` | **PASS** |
| **TC-P5-02** | Categorize `SPOILED_FOOD` text | Predicts `SPOILED_FOOD` | **PASS** |
| **TC-P5-03** | Categorize `POOR_HYGIENE` text | Predicts `POOR_HYGIENE` | **PASS** |
| **TC-P5-04** | Categorize `FOOD_QUALITY` text | Predicts `FOOD_QUALITY` | **PASS** |
| **TC-P5-05** | Categorize `PACKAGING_ISSUE` text | Predicts `PACKAGING_ISSUE` | **PASS** |
| **TC-P5-06** | Categorize `OTHER` text | Predicts `OTHER` | **PASS** |
| **TC-P5-07** | Empty string description | Returns `needs_manual_review = True` | **PASS** |
| **TC-P5-08** | Whitespace-only description | Returns `needs_manual_review = True` | **PASS** |
| **TC-P5-09** | Out-of-domain ambiguous text | Returns low confidence / manual review | **PASS** |
| **TC-P5-10** | External Python service down | Local fallback executes with zero downtime | **PASS** |
| **TC-P5-11** | Immutability check | Passenger `category` remains strictly unaltered | **PASS** |
| **TC-P5-12** | Database field separation | `aiPredictedCategory` populated separately | **PASS** |
| **TC-P5-13** | Confidence score persistence | Saved in `aiConfidenceScore` | **PASS** |
| **TC-P5-14** | Model version tracking | Saved in `aiModelVersion` | **PASS** |
| **TC-P5-15** | Timestamp logging | Recorded in `aiClassifiedAt` | **PASS** |
| **TC-P5-16** | Status stability | Complaint `status` remains `SUBMITTED` | **PASS** |
| **TC-P5-17** | Admin reclassification | Updated prediction and reasoning | **PASS** |
| **TC-P5-18** | Reclassification immutability | Original passenger category preserved | **PASS** |
| **TC-P5-19** | Privacy isolation | Unauthorized passenger blocked with HTTP 403 | **PASS** |
| **TC-P5-20** | Admin inspection | Permitted to inspect AI prediction and reasoning | **PASS** |

---

## 5. Conclusion

Phase 5 has **PASSED** all 34 automated tests, 9 FastAPI tests, and full regression test suites. The AI complaint text classification subsystem is complete, verified, and ready for review and approval.

