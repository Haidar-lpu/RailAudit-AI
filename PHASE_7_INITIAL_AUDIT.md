# RailAudit AI — Phase 7 Initial System Audit
## Comprehensive Architecture Review, Integration Gap Analysis & Optimization Blueprint

**Platform:** RailAudit AI — AI-Powered Railway Food Quality Audit Platform  
**Target Architecture:** Next.js 14.2 App Router, PostgreSQL 16, Prisma 5.22, Python 3.13 FastAPI, Scikit-learn 1.9.1, Tailwind CSS  
**Auditor:** DeepMind System Integration Agent  
**Date:** November 2026  
**Status:** AUDIT COMPLETE — MANDATORY PRE-REQUISITE FOR PHASE 7 IMPLEMENTATION

---

## 1. Executive Summary & Audit Mandate

Phase 7 represents the final consolidation, cross-module integration, performance optimization, and rigorous stabilization phase of **RailAudit AI**. Phases 1 through 6 delivered individual functional layers:
- **Phase 1:** Core UI layout shells, navigation, and reusable component library.
- **Phase 2:** PostgreSQL schema, database relations, partial unique index, and trigger immutability.
- **Phase 3:** Database-backed sessions, BCrypt password hashing, and multi-role RBAC (`PASSENGER`, `AUDITOR`, `ADMIN`).
- **Phase 4:** Passenger complaint intake, Cloudinary image upload pipeline, and passenger data isolation.
- **Phase 5:** Scikit-learn TF-IDF + Logistic Regression text classification microservice, resilient Next.js bridge, and non-destructive AI persistence.
- **Phase 6:** Admin/Auditor operational dashboards, complaint triage, auditor workload tracking, vendor compliance tracking, complaint assignment/reassignment, and field investigation reporting.

Per strict Phase 7 instructions:
> *"BEGIN WITH THE PHASE 7 INITIAL SYSTEM AUDIT ONLY. DO NOT MODIFY IMPLEMENTATION CODE UNTIL THE AUDIT IS COMPLETE AND DOCUMENTED."*

This document inventories the entire system state, inspects every API route handler, database transaction, role boundary, and data flow, and itemizes every identified integration gap, edge-case vulnerability, performance bottleneck, and race condition that must be addressed during Phase 7.

---

## 2. System Architecture Inventory & Component Status

| Layer / Subsystem | Primary Technologies | File Locations | Operational Status |
|---|---|---|---|
| **Frontend Framework** | Next.js 14.2.35 (App Router, Server & Client Components, React 18) | `src/app/`, `src/components/` | Operational (32 production routes compiled) |
| **Styling & Icons** | Tailwind CSS 3.4.1, Lucide React 0.460.0 | `src/app/globals.css`, `tailwind.config.js` | Operational (Clean custom railway palette) |
| **Database & ORM** | PostgreSQL 16 on `localhost:5432` (`rail_audit_ai`), Prisma 5.22.0 | `prisma/schema.prisma`, `prisma/migrations/` | Operational (6 migrations applied, schema synchronized) |
| **Database Immutability** | Native PostgreSQL function & trigger (`trg_complaint_status_history_immutability`) | Migration `20261108064500_phase2_corrections` | Active (Blocks direct SQL `UPDATE` and `DELETE`) |
| **Database Constraints** | Partial unique index on `complaint_assignments(complaintId) WHERE "isActive" = true` | Migration `20261108064500_phase2_corrections` | Active (Enforces single active auditor assignment) |
| **Authentication & RBAC** | Database sessions, BCrypt (cost 10), HttpOnly cookies, Edge Middleware | `src/lib/auth.js`, `src/middleware.js`, `src/app/api/auth/` | Operational (Session validation & route guarding) |
| **Image Storage Pipeline** | Cloudinary v2 SDK with offline local storage fallback | `src/lib/cloudinary.js`, `public/uploads/` | Operational (Max 5MB, JPEG/PNG/WebP, max 5 images) |
| **AI Classification Microservice** | Python 3.13, FastAPI 0.115.6, Uvicorn 0.34.0, Scikit-learn 1.9.1 | `ml/service.py`, `ml/inference.py`, `ml/models/` | Operational (TF-IDF + Logistic Regression, Port 8000) |
| **Next.js AI Bridge** | Fetch with AbortController timeout & zero-downtime heuristic fallback | `src/services/ai/classifier.js` | Operational (5000ms timeout, calibrated thresholds) |
| **Admin Operations** | Dashboard KPIs, Recharts, Triage, Assign/Reassign, Auditor/Vendor mgmt | `src/app/(admin)/`, `src/services/db/` | Operational |
| **Auditor Workbench** | Assigned Queue, Investigation intake, Status auto-advance, Mandate check | `src/app/(auditor)/`, `src/services/db/` | Operational |

---

## 3. Database Schema & Migration Integrity Audit

### Applied Migrations
1. `20261108000000_init`: Base schema defining `User`, `Vendor`, `Complaint`, `ComplaintImage`, `ComplaintAssignment`, `Investigation`, `ComplaintStatusHistory`.
2. `20261108064500_phase2_corrections`: Added partial unique index for single active assignment and immutable history trigger.
3. `20261108083000_phase2_status_history_ondelete_restrict`: Enforced `ON DELETE RESTRICT` on `ComplaintStatusHistory.changedById`.
4. `20261108091500_phase3_auth_sessions`: Added `Session` model for database-backed session management.
5. `20261108111626_add_pnr_to_complaints`: Added `pnrNumber` column to `complaints` table.
6. `20261108142212_add_ai_metadata_fields`: Added `aiModelVersion`, `aiClassifiedAt`, and `aiClassificationStatus` columns to `complaints` table.

### Schema Integrity Verification
- **Prisma Schema Validation:** Passed (`npx prisma validate` confirmed syntax and relation consistency).
- **Migration Status:** Confirmed synchronized (`Database schema is up to date! 6 migrations found`).
- **Referential Integrity Constraints:**
  - `Complaint.submittedById` -> `User.id` (`ON DELETE RESTRICT`).
  - `Complaint.vendorId` -> `Vendor.id` (`ON DELETE SET NULL`).
  - `ComplaintImage.complaintId` -> `Complaint.id` (`ON DELETE CASCADE`).
  - `ComplaintAssignment.complaintId` -> `Complaint.id` (`ON DELETE RESTRICT`).
  - `ComplaintAssignment.auditorId` -> `User.id` (`ON DELETE RESTRICT`).
  - `ComplaintStatusHistory.complaintId` -> `Complaint.id` (`ON DELETE RESTRICT`).
  - `ComplaintStatusHistory.changedById` -> `User.id` (`ON DELETE RESTRICT`).
  - `Investigation.complaintId` -> `Complaint.id` (`ON DELETE RESTRICT`).
  - `Investigation.auditorId` -> `User.id` (`ON DELETE RESTRICT`).
  - `Investigation.vendorId` -> `Vendor.id` (`ON DELETE SET NULL`).
  - `Session.userId` -> `User.id` (`ON DELETE CASCADE`).

---

## 4. End-to-End Workflow Audit & Findings

### A. Passenger Workflow Audit
1. **Registration:** `POST /api/auth/register` strictly enforces `role: 'PASSENGER'`, hashes password with BCrypt (cost factor 10), and handles unique email/phone conflicts gracefully with HTTP 409.
2. **Login & Session:** `POST /api/auth/login` verifies credentials, checks `user.status === 'ACTIVE'`, creates a 256-bit cryptographically secure session, and sets an `HttpOnly` cookie.
3. **Complaint Submission:** `POST /api/complaints` accepts multipart/form-data or JSON, validates via Zod (`complaintSubmissionSchema`), validates image sizes/MIME types, saves image metadata in `complaint_images`, persists complaint atomically with initial status history (`SUBMITTED`), and triggers non-blocking AI classification.
4. **Data Isolation:** `getPassengerComplaintById()` ensures passengers can ONLY retrieve grievances where `submittedById === user.id`. Attempts by other passengers return HTTP 403.
5. **Identified Gap / Finding P-1:** In `src/services/db/complaints.js`, `createPassengerComplaint({ complaintData, submittedById, uploadedImages })` accepts an object. When called with positional arguments `(complaintData, submittedById, uploadedImages)`, destructuring fails silently. The function must be made polymorphic to handle both signatures.

### B. Administrator Workflow Audit
1. **Dashboard KPIs:** `GET /api/admin/dashboard` aggregates real database metrics (`total`, `submitted`, `underReview`, `assigned`, `underInvestigation`, `resolved`, `rejected`, `activeAuditors`, `activeVendors`).
2. **Complaint Management:** `getAdminComplaints()` supports multi-column text search, status filters, category filters, priority filters, and pagination.
3. **Auditor & Vendor Management:** `GET/POST /api/admin/auditors` and `GET/POST /api/admin/vendors` allow administrators to register personnel, track live workloads/grievance loads, and toggle suspension status.
4. **Assignment & Reassignment:** `POST /api/complaints/[id]/assign` validates that assigner is `ADMIN` and assignee is `AUDITOR`. It atomically deactivates previous assignments and activates the new assignment, advancing status to `ASSIGNED`.
5. **Priority Overrides:** `PATCH /api/complaints/[id]/priority` is strictly restricted to `ADMIN`.
6. **Identified Gap / Finding A-1:** In `getAdminDashboardStats()`, 7-day daily trend generation iterates through all complaints created in the last 14 days and groups them in Node.js memory. As complaint volume grows into tens of thousands, this query should be optimized using targeted date ranges or database aggregation to avoid memory pressure.

### C. Auditor Workflow Audit
1. **Auditor Workbench:** `GET /api/auditor/dashboard` computes metrics for the calling auditor (`totalAssigned`, `newAssignments`, `underInvestigation`, `completedInvestigations`).
2. **Assigned Case Queue:** `getAuditorAssignedComplaints(auditorId)` queries complaints where `assignments: { some: { auditorId, isActive: true } }`.
3. **Investigation Intake:** `POST /api/auditor/investigations` records findings, inspection location, action taken, and outcome. If outcome indicates resolution/penalty, status automatically advances to `RESOLVED` and sets `resolvedAt`; otherwise advances to `UNDER_INVESTIGATION`.
4. **Identified Gap / Finding AU-1 (Authorization Leak in `GET /api/complaints`):** In `src/app/api/complaints/route.js`, when an `AUDITOR` calls `GET /api/complaints`, the handler falls through to `const complaints = await getComplaints()`, which returns **all complaints across the entire railway** without restricting to the auditor's active jurisdiction. It should strictly call `getAuditorAssignedComplaints(user.id)` or return HTTP 403.
5. **Identified Gap / Finding AU-2 (Missing Jurisdiction Check in `GET /api/complaints/[id]`):** In `src/app/api/complaints/[id]/route.js`, `getPassengerComplaintById(id, user.id, user.role)` checks ownership for `PASSENGER`, but for `AUDITOR` it allows read access to **any complaint in the database**, bypassing the active assignment mandate check! It must enforce that the auditor has an active assignment for that complaint.
6. **Identified Gap / Finding AU-3 (Missing Jurisdiction Check in `POST /api/complaints/[id]/classify`):** An auditor can trigger reclassification on complaints assigned to another auditor or region. It should verify active assignment ownership.
7. **Identified Gap / Finding AU-4 (Role Contradiction in `POST /api/auditor/investigations`):** Line 40 checks `if (user.role !== 'AUDITOR' && user.role !== 'ADMIN')`, but line 56 passes `auditorId: user.id` to `recordInvestigation()`, which strictly rejects `ADMIN` with a `ValidationError`. The route should either restrict to `AUDITOR` only, or properly handle administrative recording.

---

## 5. Security & Authorization Audit Findings

| Vulnerability / Risk | Severity | Affected Component | Analysis & Mitigation |
|---|---|---|---|
| **Auditor Cross-Jurisdiction Read** | **HIGH** | `GET /api/complaints`, `GET /api/complaints/[id]` | Auditors can query complaints outside their assigned jurisdiction. **Fix:** Enforce active assignment ownership check on both endpoints. |
| **Unassigned Reclassification** | **MEDIUM** | `POST /api/complaints/[id]/classify` | Auditor can trigger AI classification for cases not assigned to them. **Fix:** Verify `user.role === 'ADMIN' || activeAssignment.auditorId === user.id`. |
| **XSS in Complaint Descriptions** | **MEDIUM** | Complaint presentation components | User-submitted text rendered in UI. **Audit:** React automatically escapes text in JSX string interpolations; verify no `dangerouslySetInnerHTML` is used for user content. |
| **SQL Injection Risk** | **LOW** | Prisma queries | All queries use Prisma parameterized queries and `$executeRawUnsafe` is used only in test assertions with sanitized UUIDs. No dynamic string concatenation in production queries. |
| **Password Hash Exposure** | **LOW** | User serialization | Sanitization helper `sanitizeUser()` strips `passwordHash`. Verified in `login`, `register`, `me`, and session queries. |
| **Session Security** | **LOW** | Cookie configuration | Cookies use `HttpOnly: true`, `SameSite: 'lax'`, `path: '/'`, and `secure: process.env.NODE_ENV === 'production'`. Session tokens generated with 32 cryptographically secure random bytes (256-bit entropy). |
| **Image Upload Abuse** | **LOW** | Cloudinary & Local Fallback | Strict MIME type validation (JPEG, PNG, WebP), 5MB size ceiling, maximum 5 images per complaint enforced on server. |

---

## 6. AI Microservice & Bridge Resilience Audit

1. **Non-Destructive Invariant:**
   - Database column `complaints.category` holds the authentic passenger grievance category and is NEVER modified by the AI bridge or reclassification service.
   - AI outputs are strictly persisted to dedicated columns: `aiPredictedCategory`, `aiConfidenceScore`, `aiClassificationReasoning`, `aiModelVersion`, `aiClassifiedAt`, and `aiClassificationStatus`.
2. **Lifecycle Status Isolation:**
   - Neither the FastAPI inference service nor the Next.js AI bridge modifies `Complaint.status` or `Complaint.priority`. Status remains `SUBMITTED` until acted upon by human personnel.
3. **Confidence Level Consistency:**
   - Both FastAPI (`ml/inference.py`) and Next.js (`src/services/ai/classifier.js`) adhere to identical thresholds:
     - `HIGH`: $\ge 0.70$
     - `MEDIUM`: $\ge 0.50 \text{ and } < 0.70$
     - `LOW`: $< 0.50$ (with `needs_manual_review = true`)
4. **Resilience & Fallback:**
   - If the Python microservice is offline, timed out, or unreachable, `classifyComplaintText` catches the error, logs a warning, and executes `classifyTextFallback(text)`. Complaint submission never fails due to AI downtime.

---

## 7. Performance & Optimization Audit

| Area | Observed Behavior | Optimization Target |
|---|---|---|
| **Complaint Table Rendering** | Renders attached images without responsive sizing attributes | Add explicit aspect ratio and lazy loading for thumbnails |
| **Admin Stats Aggregations** | `allComplaintsForTrend` fetches all complaints within 14 days and processes daily buckets in memory | Keep query lightweight by selecting only `createdAt`, `status`, `resolvedAt` |
| **Vendor Grievance Counts** | `getVendorsWithStats()` loads all complaints per vendor into memory to count open vs resolved | Refactor query using Prisma `_count` filtering or selective grouping |
| **Next.js Production Build** | Compiles 32 routes with 0 warnings or errors | Verify bundle sizes remain under 150kB first load JS per route |
| **FastAPI Bridge Latency** | Timeout configured to 5000ms with non-blocking async execution | Maintain async non-blocking pattern so passenger UI response is instantaneous |

---

## 8. Phase 7 Remediation Plan & Execution Roadmap

To address all identified audit findings cleanly without regressions, Phase 7 will execute in controlled sub-phases:

```mermaid
flowchart TD
    subgraph Phase 7 Execution Roadmap
        A[Sub-phase A: Initial System Audit] --> B[Sub-phase B: Cross-Module Integration & Security Fixes]
        B --> C[Sub-phase C: Performance & Query Optimization]
        C --> D[Sub-phase D: End-to-End Workflow Verification Test Suite]
        D --> E[Sub-phase E: Complete Platform Regressions across Phases 2-6]
        E --> F[Sub-phase F: Production Build & Final Documentation]
    end
```

### Specific Fixes Scheduled for Sub-phase B:
1. **Fix AU-1 & AU-2:** Enforce active assignment ownership checks in `GET /api/complaints` and `GET /api/complaints/[id]`.
2. **Fix AU-3:** Enforce assignment check in `POST /api/complaints/[id]/classify`.
3. **Fix AU-4:** Restrict `POST /api/auditor/investigations` to `AUDITOR` role only.
4. **Fix P-1:** Make `createPassengerComplaint` polymorphic (supporting both object and positional params).
5. **Optimize Vendor Queries:** Enhance `getVendorsWithStats` to use optimized database counting.

---

## 9. Conclusion & Audit Sign-Off

The RailAudit AI platform exhibits solid architectural foundations with strong database-level immutability triggers, partial unique indexes, session security, and non-destructive AI isolation. 

The integration gaps identified in this audit (principally around auditor route jurisdiction boundaries and service parameter flexibility) are well-defined, localized, and ready for systematic resolution.

**The Initial System Audit is complete. Proceeding to Sub-phase B (Cross-Module Integration & Security Fixes).**
