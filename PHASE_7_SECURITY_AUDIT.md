# RailAudit AI — Phase 7 Security Audit Report
## Architectural Vulnerability Assessment & Security Controls Verification

**Document Version:** 1.1.0  
**Audit Scope:** Prototype Application Security, Authentication Lifecycle, Role Boundaries, Database Triggers & API Authorization  
**Audit Context:** Engineering Verification & Pre-Deployment Assessment (Non-Regulatory / Local Prototype Scope)  
**Date:** November 2026  

---

## 1. Executive Security Summary & Scope Disclaimer

This security audit evaluates the defensive controls and architectural integrity of the **RailAudit AI** platform within its current development and staging milestone.

> [!NOTE]
> **Scope & Certification Disclaimer:**  
> This assessment represents an engineering verification of application-level and database-level security controls implemented in software. It does **not** constitute an official Indian Railways cybersecurity certification, STQC certification, CERT-In clearance, or production compliance sign-off. Production deployment will require formal third-party penetration testing and infrastructure hardening.

---

## 2. Security Controls Categorization

To maintain complete audit accuracy, platform security mechanisms are categorized into three explicit tiers:

```mermaid
flowchart TD
    subgraph Tier1["Tier 1: Implemented & Verified Controls"]
        T1A["BCrypt Password Hashing (Cost 10)"]
        T1B["256-bit DB Sessions with Invalidation"]
        T1C["Two-Tier RBAC (Middleware + Layouts)"]
        T1D["PostgreSQL Trigger Immutability (P0001)"]
        T1E["Partial Unique Index (P2002)"]
        T1F["Parameterized Queries (Prisma ORM)"]
        T1G["Zod Payload & MIME/Size Validation"]
    end

    subgraph Tier2["Tier 2: Partially Implemented / Gaps Identified"]
        T2A["Session Cookies: secure=false in local dev"]
        T2B["FastAPI Microservice: Unrestricted Local CORS"]
        T2C["Local-Only Audit Trail (No Remote Replication)"]
    end

    subgraph Tier3["Tier 3: Future Production Recommendations"]
        T3A["Gateway-Level WAF & Rate Limiting"]
        T3B["In-Stream Anti-Malware / Virus Scanning"]
        T3C["Offsite WORM / S3 Glacier Log Vaulting"]
        T3D["Multi-Factor Authentication (MFA / 2FA)"]
    end
```

---

## 3. Tier 1: Controls Implemented and Verified

The following controls have been implemented, tested, and verified via automated test suites:

| Control Domain | Architectural Implementation | Verification Method & Evidence |
| :--- | :--- | :--- |
| **Authentication & Password Storage** | `bcryptjs` hashing with standard cost factor 10. Passwords never stored in plaintext. | Verified in `test_phase3_final_verification.js` and `test_phase7_integration.js`: Hash length 60 chars, prefix `$2a$`. |
| **Session Lifecycle Management** | High-entropy 256-bit tokens stored in PostgreSQL `Session` table. Expiration strictly checked (`7 days`); instant invalidation and deletion upon logout. | Verified in `test_phase7_integration.js` (Checks 7–9): Token deletion purges record; expired tokens rejected. |
| **Active Account Enforcement** | User status checked on every authenticated operation (`status === 'ACTIVE'`). `SUSPENDED` and `INACTIVE` accounts blocked. | Verified in `test_phase3_final_verification.js` (Checks 9–10) and `test_phase6_admin_auditor.js`. |
| **Role-Based Access Control (RBAC)** | Two-tier enforcement: Edge middleware (`src/middleware.js`) + Server Component layout guards (`requireRole`) + Route Handler checks. | Verified across Passenger, Auditor, and Admin routes: Cross-role access returns `HTTP 403 Forbidden` or redirect to `/login`. |
| **Jurisdiction & Data Isolation** | `GET /api/complaints` and `GET /api/complaints/[id]` partition data by actor. Auditors can only inspect complaints actively assigned to them; passengers can only access self-submitted grievances. | Verified in `test_phase7_integration.js` (Checks 22–25, 39–42). Unassigned auditors strictly receive 403. |
| **SQL Injection Prevention** | 100% of runtime application queries execute through Prisma ORM parameterized statements. | Verified: No dynamic string concatenation in SQL application services. |
| **Status History Immutability** | PostgreSQL trigger `trg_complaint_status_history_immutability` intercepts SQL `UPDATE` and `DELETE` commands and raises exception `P0001`. | Verified in `test_phase7_integration.js` (Checks 48–49) and `verify_phase6_lifecycle.js` (Checks 26–27). |
| **Single Active Assignment Invariant** | PostgreSQL partial unique index on `complaint_assignments(complaintId) WHERE "isActive" = true`. | Verified in `test_phase7_integration.js` (Check 38): Concurrent active assignment rejected with `P2002`. |
| **Input Validation & Sanitization** | Comprehensive Zod schemas (`complaintSubmissionSchema`, `loginSchema`, `registerSchema`, `auditorCreationSchema`). | Verified: Malformed payloads, out-of-range text, and invalid enums rejected with HTTP 400. |
| **Non-Destructive AI Separation** | `Complaint.category` stores authentic passenger selection; AI classification writes exclusively to separate `aiPredictedCategory` fields. | Verified in `test_phase7_integration.js` (Check 21): Passenger category never overwritten. |

---

## 4. Tier 2: Partially Implemented Controls & Identified Gaps

The following controls are partially implemented or exhibit architectural constraints that must be acknowledged:

### 4.1 Cookie Security Policy (`secure` Flag)
- **Current State:** Configured in `src/lib/auth.js` as `secure: process.env.NODE_ENV === 'production'`.
- **Limitation:** In local development and staging environments running over HTTP, cookies are transmitted without the `Secure` attribute (`HttpOnly` and `SameSite=Lax` remain active).
- **Required Production Step:** Enforce strict HTTPS terminating at reverse proxy or load balancer with HSTS enabled before production deployment.

### 4.2 AI Microservice Network Isolation & CORS
- **Current State:** The Python FastAPI microservice runs on loopback `127.0.0.1:8000`. In `ml/service.py`, `CORSMiddleware` is configured to allow `allow_origins=["*"]` for local developmental ease.
- **Limitation:** Although the service is not exposed to the public internet, internal loopback callers are not origin-restricted.
- **Required Production Step:** Bind FastAPI strictly to a Unix domain socket or internal Docker network bridge, and restrict CORS origin exclusively to the Next.js production host.

### 4.3 Database Trigger Immutability vs. Superuser Bypass
- **Current State:** The PostgreSQL trigger blocks standard application role modifications to `complaint_status_history`.
- **Limitation:** A database superuser (`postgres`) possessing raw DDL permissions can disable the trigger or alter the table directly.
- **Required Production Step:** Provision a dedicated application database user with restricted `SELECT`, `INSERT`, `UPDATE` grants, explicitly revoking `ALTER TABLE` and trigger manipulation permissions.

---

## 5. Tier 3: Unimplemented Controls & Production Recommendations

The following enterprise security controls are **not** implemented in the current prototype and represent necessary prerequisites for production launch (Phase 8):

### 5.1 Application Rate Limiting & Brute-Force Throttling
- **Status:** **NOT IMPLEMENTED IN APPLICATION CODE**
- **Vulnerability Risk:** `/api/auth/login` and `/api/auth/register` endpoints do not maintain sliding-window token buckets or IP-based connection limits. While BCrypt hashing introduces deliberate CPU cost (10 rounds, ~80ms per attempt) to slow brute-force attacks, it does not prevent automated credential-stuffing denial of service.
- **Remediation Plan:** Deploy an edge reverse proxy (Cloudflare / NGINX) or implement Redis-backed distributed rate limiting (e.g., Upstash / `@upstash/ratelimit`) enforcing a maximum of 5 failed login attempts per IP per 15-minute window.

### 5.2 Uploaded File Antivirus & Malware Scanning
- **Status:** **NOT IMPLEMENTED IN APPLICATION CODE**
- **Vulnerability Risk:** The complaint submission pipeline validates file extension, MIME type (`image/jpeg`, `image/png`, `image/webp`), and file size (max 5 MB). However, uploaded files are forwarded directly to Cloudinary without in-stream heuristic virus or malware inspection.
- **Remediation Plan:** Integrate an antivirus scanning microservice (such as ClamAV daemon) into the upload buffer pipeline, or enable Cloudinary’s automated malware scanning add-on for uploaded assets.

### 5.3 Offsite Immutable Audit Log Vaulting
- **Status:** **NOT IMPLEMENTED IN PROTOTYPE**
- **Vulnerability Risk:** All status transition histories, auditor assignments, and investigation memos are stored within the primary local PostgreSQL instance. If the database host suffers catastrophic data loss or administrative tampering, no independent off-site audit log exists.
- **Remediation Plan:** Implement continuous, write-once-read-many (WORM) export of status history and investigation records to an immutable cloud vault (such as AWS S3 Glacier with Object Lock Compliance Mode or Azure Immutable Blob Storage).

### 5.4 Multi-Factor Authentication (MFA / 2FA)
- **Status:** **NOT IMPLEMENTED IN PROTOTYPE**
- **Vulnerability Risk:** Administrative and auditor accounts rely entirely on single-factor password authentication.
- **Remediation Plan:** Introduce Time-Based One-Time Password (TOTP / RFC 6238) multi-factor authentication for all `ADMIN` and `AUDITOR` accounts prior to enterprise rollout.

---

## 6. Audit Conclusion & Sign-Off

The RailAudit AI application demonstrates robust foundational security architecture, including verified two-tier RBAC, high-entropy session management, parameterization, and database-level trigger immutability. 

The security posture is appropriate for an engineering prototype and integration demonstration. Full regulatory compliance and production security clearance will require implementing the Tier 3 edge controls (WAF rate limiting, in-stream malware scanning, offsite WORM archiving, and MFA).
