# RailAudit AI — Master Implementation Checklist

**Platform:** AI-Powered Railway Food Quality Audit Platform  
**Architecture:** Next.js 14 App Router, PostgreSQL 16, Prisma 5.22, Tailwind CSS, Cloudinary, Python Scikit-learn  
**Language:** JavaScript ES6+ (Strictly No TypeScript) & Python 3.13 for ML service

---

## Phase Breakdown & Progress Status

- [x] **Phase 1: Project Foundation & UI Architecture** *(Completed & Audited)*
  - [x] Next.js 14 App Router initialized with pure JavaScript.
  - [x] Tailwind CSS design system with customized Indian Railways railway palette.
  - [x] Reusable component library (`Input`, `Select`, `Textarea`, `Button`, `Badge`, `Card`, `Modal`).
  - [x] Layout shells for Public, Passenger, Admin, and Auditor routes.
  - [x] Landing page with public navigation and how-it-works overview.
  - [x] Phase 1 implementation report & final audit report generated.

- [x] **Phase 2: Database & Backend Foundation** *(Completed & Audited)*
  - [x] PostgreSQL 16 configured locally on `localhost:5432` (`rail_audit_ai`).
  - [x] Prisma ORM installed and configured (`@prisma/client@5.22.0`).
  - [x] Models: `User`, `Vendor`, `Complaint`, `ComplaintImage`, `ComplaintAssignment`, `Investigation`, `ComplaintStatusHistory`, `Session`.
  - [x] PostgreSQL partial unique index on `complaint_assignments(complaintId) WHERE "isActive" = true`.
  - [x] PostgreSQL trigger `trg_complaint_status_history_immutability` enforcing true database-level append-only history.
  - [x] Foreign key integrity with `ON DELETE RESTRICT` on status history author deletion.
  - [x] Idempotent seed script (`prisma/seed.js`) populating synthetic prototype records.
  - [x] Phase 2 documentation and audit reports generated.

- [x] **Phase 3: Authentication & Authorization** *(Completed & Audited)*
  - [x] Database-backed session store via `Session` model.
  - [x] Passenger registration (`POST /api/auth/register`) with Zod validation, duplicate check, and role tampering protection.
  - [x] Multi-role login (`POST /api/auth/login`) with BCrypt password hashing (`bcryptjs` cost factor 10).
  - [x] Active user status enforcement (`status === 'ACTIVE'`), blocking suspended/inactive accounts.
  - [x] HttpOnly cookie session management (`railaudit_session`).
  - [x] Session revocation on logout (`POST /api/auth/logout`) and session query (`GET /api/auth/me`).
  - [x] Two-tier role protection: Next.js Edge Middleware (`src/middleware.js`) + Server Component layout guards.
  - [x] Global client `AuthContext` with login/register/logout actions.
  - [x] Real UI integration in `/login`, `/register`, `DashboardHeader`, `DashboardSidebar`, and `PublicNavbar`.
  - [x] Phase 3 documentation and audit reports generated.

- [x] **Phase 4: Passenger Complaint Management & Image Uploads** *(Completed & Verified)*
  - [x] Server-side unique complaint reference number generation (`CMP-YYYY-XXXXX`).
  - [x] Functional complaint submission form (`/passenger/complaints/new`) capturing train, coach/seat, PNR, station, category, food item, description, vendor, and photographs.
  - [x] Migration applied: `20261108111626_add_pnr_to_complaints` adding `pnrNumber` column.
  - [x] Cloudinary image upload handling with size (max 5MB), format (JPEG/PNG/WebP), and count (max 5) validation.
  - [x] Image metadata persisted in `ComplaintImage` model.
  - [x] Atomic complaint persistence (`Complaint`, `ComplaintImage`, `ComplaintStatusHistory`) via `prisma.$transaction`.
  - [x] My Complaints list view (`/passenger/complaints`) with status tabs and search.
  - [x] Complaint details view (`/passenger/complaints/[id]`) with journey metadata, vendor credentials, photo gallery, and immutable audit timeline.
  - [x] Strict cross-passenger data isolation: passengers can only access their own complaints (HTTP 403 / redirect).
  - [x] Live passenger dashboard aggregations (`/passenger/dashboard`).
  - [x] Automated test suite with 30/30 tests passing.
  - [x] Full regression checks (Phase 2, Phase 3, ESLint, production build) passing.
  - [x] Phase 4 implementation and test reports generated.

- [x] **Phase 5: AI Complaint Classification** *(Completed & Verified)*
  - [x] Migration applied: `20261108142212_add_ai_metadata_fields` adding `aiModelVersion`, `aiClassifiedAt`, and `aiClassificationStatus`.
  - [x] Python Scikit-learn TF-IDF + Multinomial Logistic Regression model (`rail-audit-tfidf-logreg-v1.0.0`).
  - [x] Reproducible training pipeline (`ml/train.py`) and labeled demonstration dataset (`ml/data/complaints_dataset.json`).
  - [x] Isolated FastAPI inference microservice (`ml/service.py`) exposing `/predict`, `/health`, `/metadata`.
  - [x] Next.js AI bridge service (`src/services/ai/classifier.js`) with zero-downtime resilient fallback.
  - [x] Strict non-destructive guarantee: Passenger category (`Complaint.category`) is never overwritten.
  - [x] Safe failure state: AI failure never causes an otherwise valid complaint submission to fail.
  - [x] Confidence thresholds strictly harmonized across FastAPI, bridge, DB, and UI (High >= 70%, Medium 50%-69%, Low < 50% with manual review flag).
  - [x] Administrative reclassification Route Handler (`POST /api/complaints/[id]/classify`) restricted to Admin/Auditor.
  - [x] UI integration: `AiClassificationCard` visually distinguishing passenger selection from AI predictions.
  - [x] Automated test suites: 18/18 live FastAPI integration tests, 34/34 Node.js fallback & unit tests, and 9/9 Python FastAPI tests passing.
  - [x] Full regression checks (Phase 2, Phase 3, Phase 4, ESLint, production build) passing.
  - [x] Phase 5 implementation report, ML model report, and test report generated.

- [x] **Phase 6: Admin & Auditor Dashboards, Complaint Operations & Investigation Workflows** *(Completed & Verified)*
  - [x] Live Admin Dashboard & Analytics (`/admin/dashboard`, `GET /api/admin/dashboard`) with real database metrics and dynamic Recharts.
  - [x] Server-side Admin Complaint Management (`/admin/complaints`) with multi-field search, multi-criteria filtering, and pagination.
  - [x] Dedicated Admin Complaint Operations console (`/admin/complaints/[id]`) with journey particulars, photo evidence, AI analysis, status timeline, and action bar.
  - [x] Field Auditor Management (`/admin/auditors`, `POST /api/admin/auditors`, `PATCH /api/admin/auditors/[id]`) with real-time workload tracking (`activeCases`, `completedAudits`), registration with BCrypt hashing, and status toggling (`ACTIVE` <-> `SUSPENDED`).
  - [x] Food Catering Vendor Management (`/admin/vendors`, `POST /api/admin/vendors`, `PATCH /api/admin/vendors/[id]`) with real-time complaint volumes, registration, and compliance tracking (`ACTIVE`, `UNDER_REVIEW`, `SUSPENDED`, `BLACKLISTED`).
  - [x] Complaint Assignment & Reassignment workflow (`POST /api/complaints/[id]/assign`) enforcing role integrity (Admin assigner, Auditor assignee), atomic deactivation of previous assignments, and partial unique index adherence.
  - [x] Auditor Dashboard & Workbench (`/auditor/dashboard`, `GET /api/auditor/dashboard`) with officer metrics, urgent alerts, assigned cases queue, and field activity stream.
  - [x] Auditor Assigned Complaints Queue (`/auditor/assigned-complaints`) with multi-criteria filtering and strict auditor isolation.
  - [x] Auditor Complaint Detail & Investigation Console (`/auditor/complaints/[id]`) with strict active assignment jurisdiction checking (403 for unassigned auditors).
  - [x] Field Investigation Recording & Reports (`/auditor/investigations`, `POST /api/auditor/investigations`, `GET /api/auditor/investigations/[id]`) with atomic status auto-advance to `RESOLVED` on resolution or `UNDER_INVESTIGATION`.
  - [x] Controlled Status & Priority Transitions (`PATCH /api/complaints/[id]/status`, `PATCH /api/complaints/[id]/priority`) with strict RBAC and immutable audit logging.
  - [x] Automated test suite: 62/62 Phase 6 tests passing (`scratch/test_phase6_admin_auditor.js`).
  - [x] Full regression checks (Phase 2: 6/6, Phase 3: 24/24, Phase 4: 30/30, Phase 5: 34/34, FastAPI live integration: 18/18, Python ML: 9/9, ESLint: 0 errors/warnings, Next.js build: 32 routes compiled) passing.
  - [x] Phase 6 initial audit, implementation report, and test report generated.

- [x] **Phase 7: System Integration, End-to-End Testing & Performance Optimization** *(Completed & Verified)*
  - [x] Initial Phase 7 system and architectural integrity audit (`PHASE_7_INITIAL_AUDIT.md`).
  - [x] Cross-module service polymorphic parameter handling in `createPassengerComplaint`.
  - [x] Role-based complaint query scoping in `GET /api/complaints` (auditor-assigned isolation, passenger self-only).
  - [x] Case jurisdiction enforcement on `GET /api/complaints/[id]` (HTTP 403 for unassigned auditors).
  - [x] Reclassification lock in `POST /api/complaints/[id]/classify` restricted to assigned auditors and admins.
  - [x] Investigation submission role guard in `POST /api/auditor/investigations` strictly restricted to `AUDITOR`.
  - [x] Full End-to-End Integration Test Suite (`scratch/test_phase7_integration.js`) with 50/50 checks passing.
  - [x] Complete multi-actor grievance lifecycle audit (`scratch/verify_phase6_lifecycle.js`) with 27/27 checks passing.
  - [x] Full regression test suite: Phase 2 (6/6), Phase 3 (24/24), Phase 4 (30/30), Phase 5 (34/34), FastAPI (18/18 live, 9/9 python), Phase 6 (62/62). Total 260/260 checks passing (100%).
  - [x] PostgreSQL database trigger `trg_complaint_status_history_immutability` immutability verified (P0001 on UPDATE/DELETE).
  - [x] PostgreSQL partial unique index `complaint_assignments_complaintId_active_unique` verified (P2002 on concurrent active assignments).
  - [x] Non-destructive AI prediction invariant verified: `Complaint.category` strictly untouched across all flows.
  - [x] Next.js 14 production compilation verified: 32 routes compiled, 87.5 kB shared JS, zero TypeScript files.
  - [x] ESLint validation: 0 warnings, 0 errors.
  - [x] Phase 7 implementation report generated (`PHASE_7_IMPLEMENTATION_REPORT.md`).
  - [x] Phase 7 test report generated (`PHASE_7_TEST_REPORT.md`).
  - [x] Phase 7 security audit report generated (`PHASE_7_SECURITY_AUDIT.md`).
  - [x] Phase 7 performance report generated (`PHASE_7_PERFORMANCE_REPORT.md`).

- [ ] **Phase 8: Deployment and Launch Readiness** *(Future Phase)*
