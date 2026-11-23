# PHASE 2 DATABASE & DATA ARCHITECTURE DOCUMENTATION
## Project: RailAudit AI — Railway Food Quality Audit Platform
**Version:** 2.0 (Phase 2 Corrected & Audited Schema)  
**Curriculum Alignment:** INT257 (Full-Stack Data Persistence & Relational Database Design)  
**Database Provider:** PostgreSQL 16  
**ORM:** Prisma 5.22.0  

---

## 1. Database Architecture Overview

RailAudit AI employs a normalized, relational data architecture hosted on **PostgreSQL 16** and managed via **Prisma ORM**. The data model is architected specifically to handle the multi-role lifecycle of railway passenger grievances:
1. **Passengers** submit structured food complaints bound to verifiable train journeys, coach/berth references, and evidence photographs.
2. **Vendors** (catering contractors, onboard pantries, and base kitchens) are tracked with unique license credentials, station bases, and historical complaint ledgers.
3. **Administrators** evaluate incoming grievances, triage severity levels, and assign audit cases to field officers.
4. **Audit Officers** conduct physical pantry/kitchen inspections, record lab swab findings, and recommend corrective actions or financial penalties.
5. **Complaint Status History** provides a trigger-enforced immutable audit timeline for transparency across all regional railway divisions.

---

## 2. Technology & Version Choices

| Component | Choice | Version | Rationale |
|---|---|---|---|
| **Database Engine** | PostgreSQL | `16.12 (x64)` | Enterprise ACID compliance, robust partial indexing, relational integrity, triggers, and enum support. |
| **ORM / Query Builder** | Prisma Client | `^5.22.0` | Type-safe query engine, automated SQL migrations, connection pooling support, and relational mapping. |
| **Language Target** | JavaScript ES6+ | Node.js `v24.13.0` | Strict project compliance: pure JavaScript implementation without TypeScript compilation overhead. |
| **Framework** | Next.js App Router | `14.2.24` | Server-only database access layer, preventing database credential exposure to client bundles. |

---

## 3. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    User ||--o{ Complaint : "submits (PASSENGER)"
    User ||--o{ ComplaintAssignment : "receives (AUDITOR)"
    User ||--o{ ComplaintAssignment : "creates (ADMIN)"
    User ||--o{ Investigation : "conducts (AUDITOR)"
    User ||--o{ ComplaintStatusHistory : "authorizes (changedBy)"

    Vendor ||--o{ Complaint : "associated with"
    Vendor ||--o{ Investigation : "inspected for"

    Complaint ||--o{ ComplaintImage : "contains evidence"
    Complaint ||--o{ ComplaintAssignment : "assigned via"
    Complaint ||--o{ Investigation : "investigated via"
    Complaint ||--o{ ComplaintStatusHistory : "tracked through"

    User {
        string id PK
        string fullName
        string email UK
        string phone UK
        string passwordHash
        UserRole role
        UserStatus status
        datetime createdAt
        datetime updatedAt
    }

    Vendor {
        string id PK
        string vendorName
        string licenseNumber UK
        string contactPerson
        string phone
        string email
        string station
        string railwayZone
        string address
        VendorStatus status
        datetime createdAt
        datetime updatedAt
    }

    Complaint {
        string id PK
        string complaintNumber UK
        string submittedById FK
        string vendorId FK
        string trainNumber
        string trainName
        string stationName
        datetime journeyDate
        string coachNumber
        string seatNumber
        string foodItem
        string complaintDescription
        ComplaintCategory category
        ComplaintCategory aiPredictedCategory
        float aiConfidenceScore
        string aiClassificationReasoning
        ComplaintStatus status
        Priority priority
        datetime resolvedAt
        datetime createdAt
        datetime updatedAt
    }

    ComplaintImage {
        string id PK
        string complaintId FK
        string imageUrl
        string publicId
        string originalFileName
        string mimeType
        int fileSize
        datetime createdAt
    }

    ComplaintAssignment {
        string id PK
        string complaintId FK
        string auditorId FK
        string assignedById FK
        datetime assignedAt
        boolean isActive
    }

    Investigation {
        string id PK
        string complaintId FK
        string auditorId FK
        string vendorId FK
        string findings
        string inspectionLocation
        string actionTaken
        string outcome
        datetime inspectedAt
        datetime createdAt
        datetime updatedAt
    }

    ComplaintStatusHistory {
        string id PK
        string complaintId FK
        ComplaintStatus previousStatus
        ComplaintStatus newStatus
        string changedById FK
        string remarks
        datetime changedAt
    }
```

---

## 4. Complete Schema Explanation & Models

### A. `User` Model (`users` table)
- **Primary Key:** `id` (UUID string).
- **Attributes:**
  - `fullName`: Display name of user.
  - `email`: Unique RFC-compliant email address.
  - `phone`: Unique mobile contact (optional, for PNR verification).
  - `passwordHash`: Salted hash string; nullable in Phase 2, populated during Phase 3 Authentication.
  - `role`: Enum `UserRole` (`PASSENGER`, `ADMIN`, `AUDITOR`).
  - `status`: Enum `UserStatus` (`ACTIVE`, `INACTIVE`, `SUSPENDED`).
  - `createdAt`, `updatedAt`: Automatic database timestamps.
- **Referential Integrity:** Referenced by complaints, assignments, investigations, and status history with `onDelete: Restrict` to protect audit continuity.

### B. `Vendor` Model (`vendors` table)
- **Primary Key:** `id` (UUID string).
- **Attributes:**
  - `vendorName`: Commercial entity name (e.g. *Catering Express Services Ltd*).
  - `licenseNumber`: Unique IRCTC / Railway pantry contractor license number.
  - `station`, `railwayZone`: Base operations jurisdiction.
  - `status`: Enum `VendorStatus` (`ACTIVE`, `UNDER_REVIEW`, `SUSPENDED`, `BLACKLISTED`).
- **Referential Integrity:** Complaints and investigations reference `Vendor` with `onDelete: SetNull` so vendor de-listing never erases passenger complaint archives.

### C. `Complaint` Model (`complaints` table)
- **Primary Key:** `id` (UUID string).
- **Attributes:**
  - `complaintNumber`: Unique public tracking ID (automatically indexed via unique B-tree constraint).
  - `trainNumber`, `trainName`, `coachNumber`, `seatNumber`: Journey coordinates.
  - `foodItem`: Affected meal or beverage component.
  - `complaintDescription`: Detailed passenger grievance narrative.
  - `category`: Enum `ComplaintCategory` (`FOOD_CONTAMINATION`, `SPOILED_FOOD`, `POOR_HYGIENE`, `FOOD_QUALITY`, `PACKAGING_ISSUE`, `OTHER`). **Represents the original passenger-selected category.** *Architectural Note:* In Phase 2, `category` is preserved structurally alongside dedicated AI fields (`aiPredictedCategory`, `aiConfidenceScore`, `aiClassificationReasoning`). However, it is not yet protected by a database-level immutability trigger or constraint; protection is currently enforced at the application/service layer. Database-level immutability or column triggers can be evaluated in subsequent phases.
  - `aiPredictedCategory`: Enum `ComplaintCategory` (nullable, reserved for Phase 5).
  - `aiConfidenceScore`: Float (nullable, reserved for Phase 5).
  - `aiClassificationReasoning`: Text (nullable, reserved for Phase 5).
  - `status`: Enum `ComplaintStatus` (`SUBMITTED`, `UNDER_REVIEW`, `ASSIGNED`, `UNDER_INVESTIGATION`, `RESOLVED`, `REJECTED`).
  - `priority`: Enum `Priority` (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).
  - `resolvedAt`: Nullable resolution timestamp.
- **Referential Integrity:**
  - `submittedBy`: `onDelete: Restrict`.
  - `vendor`: `onDelete: SetNull`.
  - `assignments`: `onDelete: Restrict`.
  - `investigations`: `onDelete: Restrict`.
  - `statusHistory`: `onDelete: Restrict`.
  - `images`: `onDelete: Cascade` (deliberate accessory attachment cleanup).

### D. `ComplaintImage` Model (`complaint_images` table)
- Stores metadata for uploaded photographic evidence.
- `imageUrl`, `publicId` (Cloudinary ID, populated in Phase 4), `originalFileName`, `mimeType`, `fileSize`.
- `onDelete: Cascade`: Deliberate cascade because image metadata is an accessory attachment to a complaint. However, if the complaint has any assignments, investigations, or status history, the complaint deletion is blocked by `Restrict`.

### E. `ComplaintAssignment` Model (`complaint_assignments` table)
- Preserves full chronological assignment records.
- Links `complaintId` to `auditorId` (AUDITOR role) and `assignedById` (ADMIN role).
- `isActive` boolean indicates the currently active investigating officer.
- **Database Partial Unique Index:**
  ```sql
  CREATE UNIQUE INDEX "complaint_assignments_single_active_per_complaint"
  ON "complaint_assignments"("complaintId")
  WHERE "isActive" = true;
  ```
  Guarantees that at most **one** active assignment exists per complaint in PostgreSQL.
- `onDelete: Restrict`: Prevents complaint deletion from destroying officer assignment history.

### F. `Investigation` Model (`investigations` table)
- Records on-site physical pantry checks, kitchen swab tests, and vendor corrective memos.
- Links `complaintId`, `auditorId`, and optional `vendorId`.
- Preserves `findings`, `inspectionLocation`, `actionTaken`, `outcome`, and `inspectedAt`.
- `onDelete: Restrict`: Prevents complaint deletion from destroying field inspection findings.

### G. `ComplaintStatusHistory` Model (`complaint_status_history` table)
- **Database Trigger Immutability:**
  Enforced at the PostgreSQL engine level via `trg_complaint_status_history_immutability` trigger:
  ```sql
  CREATE OR REPLACE FUNCTION prevent_complaint_status_history_mutation()
  RETURNS TRIGGER AS $$
  BEGIN
    IF TG_OP = 'UPDATE' THEN
      RAISE EXCEPTION 'ComplaintStatusHistory records are immutable and cannot be updated.';
    ELSIF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'ComplaintStatusHistory records are immutable and cannot be deleted.';
    END IF;
    RETURN NULL;
  END;
  $$ LANGUAGE plpgsql;

  CREATE TRIGGER trg_complaint_status_history_immutability
  BEFORE UPDATE OR DELETE ON "complaint_status_history"
  FOR EACH ROW
  EXECUTE FUNCTION prevent_complaint_status_history_mutation();
  ```
  Any attempt to update or delete rows in `complaint_status_history` raises an immediate SQL exception.
- `onDelete: Restrict`: Prevents complaint deletion from wiping out status timeline records.

---

## 5. Enum Definitions

| Enum Name | Allowed Values | Usage |
|---|---|---|
| `UserRole` | `PASSENGER`, `ADMIN`, `AUDITOR` | Role-based authorization and dashboard compartmentalization. |
| `UserStatus` | `ACTIVE`, `INACTIVE`, `SUSPENDED` | Account credential access control. |
| `VendorStatus` | `ACTIVE`, `UNDER_REVIEW`, `SUSPENDED`, `BLACKLISTED` | Contractor hygiene compliance rating. |
| `ComplaintCategory` | `FOOD_CONTAMINATION`, `SPOILED_FOOD`, `POOR_HYGIENE`, `FOOD_QUALITY`, `PACKAGING_ISSUE`, `OTHER` | Grievance categorization (used for both passenger selection and Phase 5 AI prediction). |
| `ComplaintStatus` | `SUBMITTED`, `UNDER_REVIEW`, `ASSIGNED`, `UNDER_INVESTIGATION`, `RESOLVED`, `REJECTED` | Complaint progression workflow. |
| `Priority` | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` | Incident triage severity. |

---

## 6. Indexing & Constraint Strategy

- **Unique Constraints:**
  - `users.email`
  - `users.phone`
  - `vendors.licenseNumber`
  - `complaints.complaintNumber`
- **Partial Unique Index (PostgreSQL Engine):**
  - `"complaint_assignments_single_active_per_complaint" UNIQUE ("complaintId") WHERE "isActive" = true`
- **Performance Indexes:**
  - `complaints(status)`: Accelerates dashboard status counters and tab filtering.
  - `complaints(priority)`: Enables rapid filtering of Critical and High severity hazards.
  - `complaints(journeyDate)`: Speeds up historical time-range reporting.
  - `complaints(submittedById)`: Optimizes passenger "My Complaints" list.
  - `complaints(vendorId)`: Optimizes vendor compliance audits.
  - `complaints(trainNumber)`: Enables train-specific recurring fault analysis.
  - `complaints(status, priority)`: Composite index optimized for the Admin live triage queue.
  - `complaint_assignments(auditorId)`: Accelerates officer assigned workbench queries.
  - `complaint_assignments(isActive)`: Speeds up active assignment filtering.
- **Removed Redundant Index:**
  - Removed duplicate `@@index([complaintNumber])` because `@unique` already establishes an identical B-tree index.

---

## 7. Service-Layer Role Integrity Rules

Enforced in `src/services/db/`:
1. **Assignment Service (`src/services/db/assignments.js`):**
   - Only users with `role: 'ADMIN'` can assign complaints.
   - Only users with `role: 'AUDITOR'` can receive complaint assignments.
   - Executes in an atomic `prisma.$transaction` deactivating prior active assignments and creating the new record.
2. **Investigation Service (`src/services/db/investigations.js`):**
   - Only users with `role: 'AUDITOR'` can record field investigations.
   - Automatically advances complaint status to `UNDER_INVESTIGATION` and records status history transition.
3. **Complaint Status Service (`src/services/db/complaints.js`):**
   - Only `ADMIN` or `AUDITOR` personnel can transition complaint statuses.
   - Status updates and status history insertion are atomic within `prisma.$transaction`.
   - Exposes zero update or delete methods for `ComplaintStatusHistory`.

---

## 8. Migration History

1. **`20261108090807_init_rail_audit_database`**: Initial database schema creating all 7 core tables, foreign keys, and 6 enums.
2. **`20261108092825_phase2_schema_corrections_and_integrity`**:
   - Replaced `Cascade` deletion with `Restrict` on `complaint_assignments` and `complaint_status_history`.
   - Added `aiPredictedCategory`, `aiConfidenceScore`, and `aiClassificationReasoning` to `complaints`.
   - Removed redundant `complaints_complaintNumber_idx`.
   - Added partial unique index `complaint_assignments_single_active_per_complaint`.
   - Added PostgreSQL trigger function and trigger `trg_complaint_status_history_immutability`.

---

## 9. Next-Phase Readiness

Phase 2 corrections and verification are **100% complete**. The database architecture is fully primed for:
- **Phase 3:** Authentication & Authorization (session-based authentication, bcrypt hashing, login/register Route Handlers, role middleware).
- **Phase 4:** Passenger Complaint Management (Prisma mutations, Cloudinary uploads, live complaint submission).
- **Phase 5:** AI Complaint Classification (populating `aiPredictedCategory`, `aiConfidenceScore`, and `aiClassificationReasoning` without mutating `category`).
