# Phase 6 Initial Project Audit
## Admin & Auditor Dashboards, Complaint Operations and Investigation Workflows
**Project:** RailAudit AI — Railway Food Quality Audit Platform  
**Date:** November 8, 2026  
**Auditor:** Full-Stack Software Architect & Next.js Developer  
**Status:** **AUDIT COMPLETED — READY FOR PHASE 6 IMPLEMENTATION**

---

## 1. Existing Functionality

The codebase has completed Phases 1 through 5 with full verification and documentation:

1. **Phase 1: Project Foundation & UI Architecture**
   - Next.js 14 App Router, React 18, Tailwind CSS with customized Indian Railways color palette (`railway-800`, `railway-900`, `alert-warning`, `alert-danger`).
   - Clean reusable component library: `Button`, `Input`, `Select`, `Textarea`, `Badge`, `Card`, `Modal`, `DataTable`, `PageHeader`, `EmptyState`, `LoadingState`.
   - Layout shells for Public, Passenger, Admin, and Auditor routes.
   - Initial UI views built with synthetic mock data (`src/lib/constants/mockData.js`).

2. **Phase 2: Database & Backend Foundation**
   - PostgreSQL 16 database running on `localhost:5432` with Prisma ORM 5.22.
   - Core relational models: `User`, `Vendor`, `Complaint`, `ComplaintImage`, `ComplaintAssignment`, `Investigation`, `ComplaintStatusHistory`, `Session`.
   - Database-level partial unique index: `complaint_assignments(complaintId) WHERE "isActive" = true` guaranteeing at most one active auditor per complaint.
   - Database-level trigger: `trg_complaint_status_history_immutability` enforcing true append-only status audit trails.
   - Strict referential integrity: `ON DELETE RESTRICT` on status history and user foreign keys.

3. **Phase 3: Authentication & Authorization**
   - Database-backed session management via `Session` table with 256-bit entropy tokens and HttpOnly secure cookies (`railaudit_session`).
   - Multi-role support (`PASSENGER`, `ADMIN`, `AUDITOR`) with BCrypt password hashing (cost factor 10).
   - Account status enforcement (`ACTIVE`, `INACTIVE`, `SUSPENDED`).
   - Two-tier security: Next.js Edge Middleware (`src/middleware.js`) + Server Component layout guards (`(admin)/admin/layout.js`, `(auditor)/auditor/layout.js`, `(passenger)/passenger/layout.js`).

4. **Phase 4: Passenger Complaint Management & Image Uploads**
   - Form-based intake with Zod validation (`/passenger/complaints/new`) generating unique reference numbers (`CMP-YYYY-XXXXX`).
   - Cloudinary image handling with size (max 5MB), format (JPEG/PNG/WebP), and count (max 5) limits.
   - Strict passenger data isolation: passengers can only access their own complaints (HTTP 403 / redirect).
   - Passenger complaints listing and detail views with immutable audit timeline.

5. **Phase 5: AI-Powered Complaint Text Classification**
   - Scikit-learn TF-IDF + Multinomial Logistic Regression model (`rail-audit-tfidf-logreg-v1.0.0`) trained on domain grievances.
   - Isolated Python FastAPI inference microservice (`ml/service.py`) and Next.js AI bridge (`src/services/ai/classifier.js`) with resilient local fallback.
   - Strict non-destructive guarantee: Passenger selection (`Complaint.category`) is never overwritten; AI predictions and explainability are stored in dedicated fields.
   - Harmonized confidence thresholds: High ($\ge 0.70$), Medium ($0.50 - 0.69$), Low ($< 0.50$ with manual review flag).
   - Reclassification route `POST /api/complaints/[id]/classify` restricted to Admins and Auditors.
   - UI integration: `AiClassificationCard` visually differentiating passenger input from AI predictions.

---

## 2. Existing Routes & APIs

### 2.1. Existing Frontend Routes
| Route | Role Access | Current Status |
| :--- | :--- | :--- |
| `/(public)` | All | Static landing page with How It Works overview. |
| `/login`, `/register` | Public / Unauthenticated | Functional auth forms integrated with database sessions. |
| `/passenger/dashboard` | `PASSENGER` | Live dashboard showing real passenger complaint stats. |
| `/passenger/complaints` | `PASSENGER` | Live complaint list with status tabs and search. |
| `/passenger/complaints/new` | `PASSENGER` | Live complaint submission form with multipart photo uploads. |
| `/passenger/complaints/[id]` | `PASSENGER`, `ADMIN` | Live complaint details with journey metadata and AI card. |
| `/admin/dashboard` | `ADMIN` | **Mock UI Shell** (renders hardcoded numbers and `MOCK_COMPLAINTS`). |
| `/admin/complaints` | `ADMIN` | **Mock UI Shell** (client-side filtering of `MOCK_COMPLAINTS`). |
| `/admin/auditors` | `ADMIN` | **Mock UI Shell** (renders `MOCK_AUDITORS`). |
| `/admin/vendors` | `ADMIN` | **Mock UI Shell** (renders `MOCK_VENDORS`). |
| `/admin/reports` | `ADMIN` | **Mock UI Shell** (renders mock charts and download cards). |
| `/auditor/dashboard` | `AUDITOR`, `ADMIN` | **Mock UI Shell** (renders hardcoded numbers and `MOCK_COMPLAINTS`). |
| `/auditor/assigned-complaints` | `AUDITOR` | **Mock UI Shell** (renders filtered `MOCK_COMPLAINTS`). |
| `/auditor/investigations` | `AUDITOR` | **Mock UI Shell** (renders mock investigations and preview modal). |
| `/auditor/profile` | `AUDITOR` | Static profile placeholder. |

### 2.2. Existing API Endpoints
| Endpoint | Method | Role Restriction | Description |
| :--- | :---: | :--- | :--- |
| `/api/auth/register` | `POST` | Public | Registers a new passenger account. |
| `/api/auth/login` | `POST` | Public | Authenticates credentials and sets session cookie. |
| `/api/auth/logout` | `POST` | Authenticated | Revokes database session and clears cookie. |
| `/api/auth/me` | `GET` | Authenticated | Returns current authenticated user profile. |
| `/api/complaints` | `POST` | `PASSENGER`, `ADMIN` | Lodges new complaint with photo uploads. |
| `/api/complaints` | `GET` | Authenticated | Returns passenger complaints or all complaints. |
| `/api/complaints/[id]` | `GET` | Authenticated | Returns complaint details with access control. |
| `/api/complaints/[id]/classify` | `POST` | `ADMIN`, `AUDITOR` | Re-evaluates complaint text with AI model. |
| `/api/vendors` | `GET` | Public / Authenticated | Returns active vendors for complaint form dropdown. |

---

## 3. Existing Database Models

All required models are already defined in `prisma/schema.prisma` and applied to PostgreSQL:

1. **`User`:** Platform users (Passengers, Administrators, Field Audit Officers) with `role` (`PASSENGER`, `ADMIN`, `AUDITOR`) and `status` (`ACTIVE`, `INACTIVE`, `SUSPENDED`).
2. **`Vendor`:** Licensed catering vendors with `status` (`ACTIVE`, `UNDER_REVIEW`, `SUSPENDED`, `BLACKLISTED`).
3. **`Complaint`:** Core grievance records with journey data, category, priority, status, and Phase 5 AI metadata fields.
4. **`ComplaintImage`:** Accessory attachment metadata with Cloudinary URLs.
5. **`ComplaintAssignment`:** Auditor case assignments with `isActive` flag, enforced by partial unique index `WHERE "isActive" = true`.
6. **`Investigation`:** Field pantry inspections and food swab findings recorded by audit officers.
7. **`ComplaintStatusHistory`:** Immutable audit transition timeline protected by database trigger.
8. **`Session`:** Server-backed session tokens.

---

## 4. Existing Reusable Components

- **Design System UI (`src/components/ui/`):**
  - `Button`: Primary, secondary, outline, ghost, danger variants with loading states and icon support.
  - `Input`: Accessible text, email, password, and number inputs with label, error, and icon props.
  - `Select`: Custom-styled select dropdown with placeholder and error states.
  - `Textarea`: Multi-line text input with label and helper text.
  - `Badge`: Status and priority color variants (`success`, `warning`, `danger`, `info`, `primary`, `neutral`).
  - `Card`, `CardHeader`, `CardTitle`, `CardContent`, `CardFooter`: Standardized card containers.
  - `Modal`: Accessible modal dialog with backdrop, title, description, and close actions.
- **Common Components (`src/components/common/`):**
  - `PageHeader`: Title, description, and action buttons.
  - `DataTable`: Generic sortable and paginated table.
  - `EmptyState`: Standardized empty state visualization with icon, title, description, and action.
  - `LoadingState`: Standardized skeleton and spinner loader.
  - `Breadcrumb`: Accessible navigation breadcrumbs.
- **Dashboard Components (`src/components/dashboard/`):**
  - `StatCard`: Key performance indicator cards with icon, trend indicator, and color variants.
  - `ComplaintTable`: Interactive complaint list with status/priority badges and view detail modal.
  - `DashboardCharts`: Recharts visualizations (`ComplaintTrendChart`, `CategoryDistributionChart`).
  - `AiClassificationCard`: Visual separation between authentic passenger input and Scikit-Learn AI predictions.

---

## 5. Missing Functionality

Before Phase 6, the administrative and auditor portals were purely client-side prototypes relying on synthetic static constants (`MOCK_COMPLAINTS`, `MOCK_AUDITORS`, `MOCK_VENDORS`). The following functionality must be implemented:

1. **Admin Dashboard Real-Time Metrics:** Live database aggregations replacing hardcoded stats (Total, Submitted, Under Review, Assigned, Under Investigation, Resolved, Rejected, Awaiting Assignment, Active Auditors, Active Vendors).
2. **Dynamic Recharts Analytics:** Charts querying live database group-by aggregations by category, status, priority, and 7-day intake/resolution trend with graceful empty states.
3. **Server-Side Complaint Management Console:** Server-side search (by reference number, train, food item, passenger), server-side filtering (status, category, priority, vendor, date range), and server-side pagination.
4. **Dedicated Complaint Operations & Details Views:** Administrative detail page (`/admin/complaints/[id]`) and Auditor detail page (`/auditor/complaints/[id]`) with live data, photo evidence, audit timeline, and action panels.
5. **Auditor Management:** Admin capabilities to list real auditors, search/filter by status, view workload (active cases, completed audits), register new audit officers (with Zod validation and BCrypt hashing), edit auditor profiles, and toggle `ACTIVE` / `SUSPENDED` status.
6. **Vendor Compliance Management:** Admin capabilities to list real vendors, search/filter by status, register new catering contractors, edit vendor info, toggle `ACTIVE` / `SUSPENDED` status, and view complaint counts per contractor.
7. **Complaint Assignment Workflow:** Admin-controlled assignment and reassignment of complaints to active auditors, ensuring transactional deactivation of prior assignment, updating status to `ASSIGNED`, and logging history.
8. **Auditor Workbench & Assigned Queue:** Auditor dashboard and assigned complaints list (`/auditor/assigned-complaints`) strictly scoped to complaints where the logged-in auditor holds an active assignment.
9. **Field Investigation Workflow:** Auditor inspection form (`/auditor/investigations`) to record physical pantry checks, sanitary observations, hygiene violations, and penalty recommendations, advancing complaint status to `UNDER_INVESTIGATION` or `RESOLVED`.
10. **Controlled Status & Priority Transitions:** Role-enforced transitions validating allowed state paths, managing priority levels, and writing immutable `ComplaintStatusHistory` entries.

---

## 6. Files That Need Modification

| File Path | Nature of Changes |
| :--- | :--- |
| `src/services/db/complaints.js` | Add `getAdminDashboardStats()`, `getAdminComplaints()` with server-side filters & pagination, `updateComplaintPriority()`. |
| `src/services/db/users.js` | Add `getAuditorsWithWorkload()`, `createAuditorUser()`, `updateUserStatus()`, `updateUserProfile()`. |
| `src/services/db/vendors.js` | Add `createVendor()`, `updateVendor()`, `updateVendorStatus()`, `getVendorWithComplaintStats()`. |
| `src/services/db/investigations.js` | Add `getAuditorDashboardStats()`, `getAuditorAssignedComplaints()`, enhance investigation recording. |
| `src/services/db/assignments.js` | Ensure full transactional safety and assignment query helpers. |
| `src/app/(admin)/admin/dashboard/page.js` | Replace mock numbers and charts with live database Server Component queries. |
| `src/app/(admin)/admin/complaints/page.js` | Convert to live server-filtered, paginated complaint operations console. |
| `src/app/(admin)/admin/auditors/page.js` | Convert to live auditor management with workload metrics and registration modal. |
| `src/app/(admin)/admin/vendors/page.js` | Convert to live vendor management with compliance ratings and contractor modal. |
| `src/app/(auditor)/auditor/dashboard/page.js` | Replace mock stats with live metrics for logged-in auditor. |
| `src/app/(auditor)/auditor/assigned-complaints/page.js` | Replace mock table with live active assignments for logged-in auditor. |
| `src/app/(auditor)/auditor/investigations/page.js` | Replace mock list with live investigations and functional intake modal. |
| `src/components/dashboard/DashboardCharts.jsx` | Update chart components to receive dynamic data props with empty state fallbacks. |

---

## 7. Files That Need Creation

| File Path | Purpose |
| :--- | :--- |
| `src/app/api/admin/dashboard/route.js` | Route handler for admin metrics and chart aggregations (`GET`). |
| `src/app/api/admin/auditors/route.js` | Route handler to list and register auditors (`GET`, `POST`). |
| `src/app/api/admin/auditors/[id]/route.js` | Route handler to update auditor profile and status (`PATCH`, `GET`). |
| `src/app/api/admin/vendors/route.js` | Route handler to list and create vendors (`GET`, `POST`). |
| `src/app/api/admin/vendors/[id]/route.js` | Route handler to update vendor info and status (`PATCH`, `GET`). |
| `src/app/api/complaints/[id]/assign/route.js` | Route handler to assign or reassign complaint (`POST`). |
| `src/app/api/complaints/[id]/status/route.js` | Route handler for controlled status transitions (`PATCH`). |
| `src/app/api/complaints/[id]/priority/route.js` | Route handler for admin priority management (`PATCH`). |
| `src/app/api/auditor/dashboard/route.js` | Route handler for auditor workbench metrics (`GET`). |
| `src/app/api/auditor/investigations/route.js` | Route handler to list and record investigations (`GET`, `POST`). |
| `src/app/api/auditor/investigations/[id]/route.js` | Route handler to inspect/update investigation (`GET`, `PATCH`). |
| `src/app/(admin)/admin/complaints/[id]/page.js` | Dedicated Admin Complaint Operations console. |
| `src/app/(auditor)/auditor/complaints/[id]/page.js` | Dedicated Auditor Complaint Investigation workbench. |
| `scratch/test_phase6_admin_auditor.js` | Comprehensive automated test suite for Phase 6. |
| `PHASE_6_INITIAL_AUDIT.md` | This audit report. |
| `PHASE_6_IMPLEMENTATION_REPORT.md` | Architectural implementation documentation. |
| `PHASE_6_TEST_REPORT.md` | Verification test report. |

---

## 8. Potential Database Changes

**Evaluation:** No database schema alterations or migrations are required.
- The existing Prisma schema created in Phase 2 and refined in Phases 4 and 5 already encompasses all required models, enums (`UserRole`, `UserStatus`, `VendorStatus`, `ComplaintCategory`, `ComplaintStatus`, `Priority`), relations, and database triggers.
- The partial unique index on `complaint_assignments(complaintId) WHERE "isActive" = true` is already active in PostgreSQL.
- The trigger `trg_complaint_status_history_immutability` is already protecting status history.
- Existing database records, seed data, and migrations must remain completely untouched.

---

## 9. Authorization Risks & Mitigations

| Risk | Threat Scenario | Mitigation Strategy |
| :--- | :--- | :--- |
| **Privilege Escalation** | A passenger calls admin assignment, auditor, or vendor APIs directly. | Every admin API route and Server Action checks `user.role === 'ADMIN'`. Non-admins receive HTTP 403 Forbidden. |
| **Auditor Overreach** | An auditor attempts to register vendors, manage other officers, or change complaint priorities. | Restricted strictly to `ADMIN` role. Route handlers reject auditors with HTTP 403 Forbidden. |
| **Cross-Auditor Data Tampering** | An auditor manipulates URL or API payload to view or record investigations on cases assigned to a colleague. | Server-side assignment ownership check: `complaint_assignments` must contain an active assignment matching `auditorId === user.id`. Non-matching requests are rejected with HTTP 403 Forbidden. |
| **Inactive / Suspended User Actions** | An auditor whose account was suspended continues filing reports via an old session. | Every state-changing API re-verifies `user.status === 'ACTIVE'` against the database on every invocation. Suspended accounts are immediately blocked. |
| **Credential & Sensitive Data Leakage** | Auditor management API returns `passwordHash` or session secrets. | All user queries use explicit Prisma `select` clauses omitting `passwordHash` and sessions. |
| **AI Side Effect Bypass** | Background AI classification accidentally updates complaint status or overwrites passenger category. | Strict isolation: `Complaint.category` is never updated. AI services only write to `aiPredictedCategory` and `aiConfidenceScore`. |

---

## 10. Proposed Implementation Sequence

To guarantee stability, implementation will proceed through the following controlled sub-phases:

```mermaid
flowchart TD
    StepA["Sub-phase A: Admin Dashboard & Live Analytics"] --> StepB["Sub-phase B: Admin Complaint Management & Details"]
    StepB --> StepC["Sub-phase C: Auditor Management (List, Register, Workload)"]
    StepC --> StepD["Sub-phase D: Vendor Management (List, Register, Stats)"]
    StepD --> StepE["Sub-phase E: Complaint Assignment & Reassignment Workflow"]
    StepE --> StepF["Sub-phase F: Auditor Dashboard & Assigned Cases Queue"]
    StepF --> StepG["Sub-phase G: Field Investigation Reporting Workflow"]
    StepG --> StepH["Sub-phase H: Controlled Status & Priority Management"]
    StepH --> StepI["Sub-phase I: Automated Test Suite & Full Regression Verification"]
```

1. **Sub-phase A: Admin Dashboard & Analytics** — Implement `getAdminDashboardStats()` aggregating live database counts and historical trends; connect Recharts visualizations to real data.
2. **Sub-phase B: Admin Complaint Management** — Implement `getAdminComplaints()` with multi-field search, filtering, and pagination; build dedicated Admin complaint details view (`/admin/complaints/[id]`).
3. **Sub-phase C: Auditor Management** — Implement `getAuditorsWithWorkload()`, `createAuditorUser()`, `updateUserStatus()`, and build admin management page (`/admin/auditors`).
4. **Sub-phase D: Vendor Management** — Implement vendor listing, contractor registration, compliance status toggles, and complaint count metrics (`/admin/vendors`).
5. **Sub-phase E: Complaint Assignment Workflow** — Implement `POST /api/complaints/[id]/assign` with transactional assignment, active assignment deactivation, status advancement to `ASSIGNED`, and history logging.
6. **Sub-phase F: Auditor Dashboard & Assigned Queue** — Implement `getAuditorDashboardStats()`, `getAuditorAssignedComplaints()`, and connect `/auditor/dashboard` and `/auditor/assigned-complaints` to live data.
7. **Sub-phase G: Field Investigation Workflow** — Implement `POST /api/auditor/investigations`, connect intake modal on `/auditor/investigations`, transition complaint to `UNDER_INVESTIGATION` or `RESOLVED`, and enforce auditor assignment ownership.
8. **Sub-phase H: Status & Priority Management** — Implement `PATCH /api/complaints/[id]/status` and `PATCH /api/complaints/[id]/priority`, enforcing valid state transitions and immutable history logging.
9. **Sub-phase I: Comprehensive Testing & Regression** — Build automated test suite (`scratch/test_phase6_admin_auditor.js`), run Phase 2–5 regressions, verify ESLint, and confirm production build.

---

## 11. Conclusion & Next Steps

The project audit is complete. The existing database structure, authentication framework, and UI design system are fully equipped to support Phase 6 without breaking changes or architectural redesign. We are now ready to commence implementation with **Sub-phase A: Admin Dashboard and Analytics**.

