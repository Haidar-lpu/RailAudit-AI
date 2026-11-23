# Phase 4 Implementation Report
## Passenger Complaint Management & Image Uploads
**Project:** RailAudit AI — Railway Food Quality Audit Platform  
**Phase:** Phase 4  
**Date:** November 8, 2026  
**Status:** **COMPLETED & VERIFIED**

---

## 1. Executive Summary

Phase 4 establishes the end-to-end **Passenger Complaint Management & Evidence Upload** engine for the **RailAudit AI** platform. It connects the authenticated passenger UI directly with PostgreSQL 16 persistence via Prisma ORM and Cloudinary image storage.

Key capabilities introduced in Phase 4:
1. **Server-Generated Unique Reference Numbers:** Automatically issues unique, human-readable case references in the standard format `CMP-YYYY-XXXXX` (e.g. `CMP-2026-18111`).
2. **Passenger Complaint Submission Form (`/passenger/complaints/new`):** Validated with React Hook Form and Zod, capturing all journey details, train specifications, coach/seat, PNR, food item, complaint category, description, vendor selection, and up to 5 photographs.
3. **Cloudinary Evidence Storage:** Validates MIME types (JPEG, PNG, WebP) and 5MB size limits, uploading image binaries to Cloudinary and persisting structured metadata in the `ComplaintImage` model.
4. **My Complaints List (`/passenger/complaints`):** Live server-side query displaying all grievances filed by the authenticated passenger with status filters and reference search.
5. **Detailed Complaint Record (`/passenger/complaints/[id]`):** Displays full grievance particulars, journey metadata, vendor credentials, photo evidence gallery, and an immutable status audit history timeline.
6. **Live Passenger Dashboard (`/passenger/dashboard`):** Aggregates real PostgreSQL counters (`Total`, `Pending Review`, `Under Investigation`, `Resolved`) and lists recent grievances.
7. **Strict Cross-Passenger Data Isolation:** Enforces database and API boundaries preventing passengers from accessing other passengers' complaints.

---

## 2. Inventory of Changes

### 2.1. Files Created
| File Path | Description |
| :--- | :--- |
| `src/lib/cloudinary.js` | Cloudinary integration service with validation rules (`MAX_IMAGES_PER_COMPLAINT = 5`, `MAX_IMAGE_SIZE_BYTES = 5MB`, `ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']`). |
| `src/lib/validations/complaint.js` | Zod schema (`complaintSubmissionSchema`) validating all passenger input fields, enums, and lengths. |
| `src/app/api/complaints/route.js` | Next.js Route Handler for `POST` (multipart form-data complaint creation with photo upload) and `GET` (passenger-scoped list query). |
| `src/app/api/complaints/[id]/route.js` | Next.js Route Handler for `GET` (complaint detail query with cross-passenger 403 access control). |
| `src/app/api/vendors/route.js` | Next.js Route Handler for `GET` (returns active licensed catering contractors for form dropdown). |
| `src/app/(passenger)/passenger/complaints/[id]/page.js` | Full-featured Server Component complaint detail view with audit timeline, journey metadata, and photo gallery. |
| `scratch/test_phase4_complaints.js` | 30-assertion automated test suite for complaint persistence, validation, isolation, and image handling. |
| `PHASE_4_IMPLEMENTATION_REPORT.md` | This architectural implementation document. |
| `PHASE_4_TEST_REPORT.md` | Comprehensive testing verification report. |

### 2.2. Files Modified
| File Path | Modifications Made |
| :--- | :--- |
| `prisma/schema.prisma` | Added optional `pnrNumber String?` field to `model Complaint`. |
| `prisma/migrations/20261108111626_add_pnr_to_complaints/` | Applied migration `20261108111626_add_pnr_to_complaints` to add `pnrNumber` column without touching existing records. |
| `src/services/db/complaints.js` | Added `generateUniqueComplaintNumber()`, `calculateInitialPriority()`, `createPassengerComplaint()`, `getPassengerComplaints()`, `getPassengerComplaintById()`, and `getPassengerDashboardStats()`. |
| `src/features/complaints/index.js` | Updated configuration, category mappings, status badge variants, and priority badge variants. |
| `src/app/(passenger)/passenger/complaints/new/page.js` | Replaced mock submission with real multipart form upload, image preview carousel, live vendor options, and confirmation screen. |
| `src/app/(passenger)/passenger/complaints/page.js` | Replaced mock data with live PostgreSQL passenger complaint list with status tabs. |
| `src/app/(passenger)/passenger/dashboard/page.js` | Replaced mock constants with live PostgreSQL passenger aggregations and recent complaints list. |
| `src/components/dashboard/ComplaintTable.jsx` | Updated to support both `complaintNumber` and legacy ID fields with masked PNR formatting. |

---

## 3. Database Schema & Migration Details

### 3.1. Migration Applied
- **Migration Name:** `20261108111626_add_pnr_to_complaints`
- **SQL Generated & Applied:**
  ```sql
  ALTER TABLE "complaints" ADD COLUMN "pnrNumber" TEXT;
  ```
- **Referential Integrity:** Preserved all existing Phase 2 seed data (10 complaints, 4 vendors, status history, investigations, assignments).

### 3.2. Models in Effect
```prisma
model Complaint {
  id                   String            @id @default(uuid())
  complaintNumber      String            @unique
  submittedById        String
  vendorId             String?
  trainNumber          String
  trainName            String?
  stationName          String
  journeyDate          DateTime
  coachNumber          String?
  seatNumber           String?
  pnrNumber            String?
  foodItem             String
  complaintDescription String            @db.Text
  category             ComplaintCategory
  aiPredictedCategory       ComplaintCategory?
  aiConfidenceScore         Float?
  aiClassificationReasoning String?      @db.Text
  status               ComplaintStatus   @default(SUBMITTED)
  priority             Priority          @default(MEDIUM)
  resolvedAt           DateTime?
  createdAt            DateTime          @default(now())
  updatedAt            DateTime          @updatedAt

  submittedBy   User                     @relation("SubmittedComplaints", fields: [submittedById], references: [id], onDelete: Restrict)
  vendor        Vendor?                  @relation(fields: [vendorId], references: [id], onDelete: SetNull)
  images        ComplaintImage[]
  assignments   ComplaintAssignment[]
  investigations Investigation[]
  statusHistory ComplaintStatusHistory[]
}

model ComplaintImage {
  id               String    @id @default(uuid())
  complaintId      String
  imageUrl         String
  publicId         String?   // Cloudinary public ID
  originalFileName String
  mimeType         String
  fileSize         Int
  createdAt        DateTime  @default(now())

  complaint Complaint @relation(fields: [complaintId], references: [id], onDelete: Cascade)
}
```

---

## 4. Architectural Workflows

### 4.1. Complaint Submission & Transaction Atomicity
When a passenger submits a complaint:
1. `POST /api/complaints` authenticates the request using `getCurrentUser()`.
2. Validates form data against `complaintSubmissionSchema`.
3. Validates uploaded files: count $\le 5$, size $\le 5\text{MB}$, MIME $\in \{\text{image/jpeg}, \text{image/png}, \text{image/webp}\}$.
4. Streams image buffers to Cloudinary (or local fallback storage).
5. Executes an atomic `prisma.$transaction`:
   - Inserts row into `complaints` with server-generated `CMP-YYYY-XXXXX`.
   - Inserts rows into `complaint_images` with Cloudinary metadata.
   - Inserts initial row into `complaint_status_history` (`newStatus: 'SUBMITTED'`).
6. Returns HTTP 201 with the created complaint and reference number.

### 4.2. Access Control & Passenger Isolation
- **List Isolation:** `GET /api/complaints` and `PassengerComplaintsPage` query exclusively where `submittedById == user.id`.
- **Detail Isolation:** `getPassengerComplaintById` checks if `requestingUserRole === 'PASSENGER' && complaint.submittedById !== requestingUserId`. If violated, throws `AuthorizationError` (HTTP 403 Forbidden).
- **Administrative Access:** Admin accounts can view all complaints for triage and auditor assignment.

