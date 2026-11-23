# Phase 3 Authentication & Authorization Documentation
## RailAudit AI — Railway Food Quality Audit Platform

**Version:** 1.0.0  
**Phase:** Phase 3 — Authentication & Authorization  
**Architecture:** Next.js 14 App Router, PostgreSQL 16, Prisma 5.22, bcryptjs  
**Runtime:** Node.js ES6+ (No TypeScript)

---

## 1. Executive Summary

Phase 3 introduces a secure, database-backed session authentication and role-based authorization system to the **RailAudit AI** platform. It provides end-to-end credentialed access control across three user personas:

1. **Passengers (`PASSENGER`)**: Can self-register, sign in, submit complaints, and view their grievance history.
2. **Administrators (`ADMIN`)**: Can access the central command dashboard, manage grievances, and assign audit units.
3. **Audit Officers (`AUDITOR`)**: Can view assigned complaints, conduct onboard pantry inspections, and log findings.

The implementation strictly avoids external proprietary SaaS auth vendors (e.g. NextAuth third-party lock-in, Clerk, Firebase, Supabase Auth), maintaining complete data sovereignty within the local PostgreSQL instance via Prisma ORM.

---

## 2. Authentication Architecture

```mermaid
sequenceDiagram
    autonumber
    actor User as Passenger / Admin / Auditor
    participant Browser as Browser Client
    participant MW as Next.js Edge Middleware
    participant API as Auth Route Handlers
    participant DB as PostgreSQL (Prisma)

    Note over User,Browser: 1. Sign In / Self-Registration
    User->>Browser: Enters credentials (Email & Password)
    Browser->>API: POST /api/auth/login (or /register)
    API->>DB: Query User & verify bcrypt hash (or create passenger)
    API->>DB: Create Session record (token, userId, expiresAt)
    API-->>Browser: Set-Cookie: railaudit_session (HttpOnly, SameSite=Lax) + 200 OK

    Note over User,Browser: 2. Protected Portal Access
    User->>Browser: Navigates to /passenger/dashboard
    Browser->>MW: Request with railaudit_session cookie
    MW-->>Browser: Allows through (or redirects to /login if missing)
    Browser->>API: Server Layout / getCurrentUser()
    API->>DB: Validate session & check role permissions
    DB-->>Browser: Render Authorized Dashboard Shell

    Note over User,Browser: 3. Logout Invalidation
    User->>Browser: Clicks "Sign Out"
    Browser->>API: POST /api/auth/logout
    API->>DB: Delete session from `sessions` table
    API-->>Browser: Set-Cookie: railaudit_session=; Max-Age=0
```

---

## 3. Database Session Model

The database session layer is stored directly in PostgreSQL under the `sessions` table, managed via Prisma ORM:

```prisma
model Session {
  id           String   @id @default(uuid())
  sessionToken String   @unique
  userId       String
  expiresAt    DateTime
  createdAt    DateTime @default(now())

  // Relationships
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([sessionToken])
  @@map("sessions")
}
```

### Key Security Attributes
- **Cryptographic Token Entropy:** Tokens are generated using `crypto.randomBytes(32).toString('hex')` (256 bits of cryptographically strong pseudo-random entropy).
- **Session Duration:** 7 calendar days (`maxAge: 604800` seconds).
- **Session Cascade:** If a user account is deleted, all corresponding sessions are automatically pruned via PostgreSQL foreign key `ON DELETE CASCADE`.
- **Database Indexing:** Both `userId` and `sessionToken` are explicitly indexed with B-tree indices for sub-millisecond lookup and invalidation.

---

## 4. API Endpoints Reference

### 4.1. `POST /api/auth/register`
Self-service passenger registration.

- **Request Body:**
  ```json
  {
    "fullName": "Arjun Verma",
    "email": "arjun.verma@example.com",
    "phone": "+91-98765-43210",
    "password": "Password@2026",
    "confirmPassword": "Password@2026"
  }
  ```
- **Validation Rules (Zod):**
  - `fullName`: Minimum 2 characters, maximum 100 characters.
  - `email`: Normalized lowercase, RFC 5322 compliant email format.
  - `phone`: Optional; validated against Indian mobile number conventions (`/^(\+91[\-\s]?)?[6-9]\d{9}$/`).
  - `password`: Minimum 8 characters, maximum 72 characters, must include at least one letter and one numeral.
  - `confirmPassword`: Must match `password` identically.
- **Security Protections:**
  - Role tampering protection: The `role` field cannot be influenced by user payload; it is hardcoded to `PASSENGER`.
  - Duplicate check: Enforces unique constraints on both `email` and `phone`.
- **Response:** `201 Created` with sanitized user object and `Set-Cookie` header.

### 4.2. `POST /api/auth/login`
Credentialed login for all user roles.

- **Request Body:**
  ```json
  {
    "email": "admin.central@railaudit.prototype.sample",
    "password": "Admin@2026"
  }
  ```
- **Processing:**
  - Case-insensitive email query against `users` table.
  - Constant-time bcrypt comparison (`bcrypt.compare`).
  - Status enforcement: Blocks accounts marked `INACTIVE` or `SUSPENDED` with HTTP 403.
  - Session creation in PostgreSQL `sessions` table.
- **Response:** `200 OK` with sanitized user profile, role-specific redirect URL (`redirectTo`), and `Set-Cookie` header.

### 4.3. `POST /api/auth/logout`
Explicit session revocation.

- **Processing:**
  - Reads `railaudit_session` cookie from incoming request.
  - Deletes session row from PostgreSQL `sessions` table.
  - Sets cookie expiration header with `Max-Age: 0`.
- **Response:** `200 OK` with `{ "success": true, "message": "Logged out successfully" }`.

### 4.4. `GET /api/auth/me`
Active session profile query.

- **Processing:**
  - Validates session token, checks expiry, and confirms active user status.
- **Response:**
  - Authenticated: `200 OK` with `{ "authenticated": true, "user": { "id", "fullName", "email", "phone", "role", "status", "createdAt" } }`.
  - Unauthenticated: `401 Unauthorized` with `{ "authenticated": false, "user": null }`.

---

## 5. Security & Cookie Specifications

| Cookie Property | Configuration Value | Security Purpose |
| :--- | :--- | :--- |
| **Name** | `railaudit_session` | Standardized application cookie identifier. |
| **HttpOnly** | `true` | Prevents client-side JavaScript access, mitigating XSS token theft. |
| **SameSite** | `lax` | Defends against Cross-Site Request Forgery (CSRF) on cross-origin transitions. |
| **Secure** | `true` in production (`false` in dev) | Enforces HTTPS transport in production deployments. |
| **Path** | `/` | Scoped to all platform routes. |
| **Max-Age** | `604800` (7 days) | Automatic expiration alignment with database record. |

---

## 6. Access Control & Route Guarding

Access control is implemented in two synergistic layers:

1. **Next.js Edge Middleware (`src/middleware.js`):**
   - Intercepts requests destined for `/passenger/:path*`, `/admin/:path*`, and `/auditor/:path*`.
   - Rapidly verifies the existence of `railaudit_session`.
   - Unauthenticated requests are immediately redirected to `/login?redirect=<target_path>`.

2. **Server Component Layout Guards:**
   - `src/app/(passenger)/passenger/layout.js`: Enforces active session; redirects unauthenticated visitors to `/login`.
   - `src/app/(admin)/admin/layout.js`: Enforces `user.role === 'ADMIN'`; redirects non-admin users to `/login?error=unauthorized`.
   - `src/app/(auditor)/auditor/layout.js`: Enforces `user.role === 'AUDITOR' || user.role === 'ADMIN'`; redirects unauthorized visitors.

---

## 7. Demo Accounts & Credentials

For prototype evaluation, seeded accounts have been updated with precomputed bcrypt hashes:

| Role | Name | Email | Password | Default Portal |
| :--- | :--- | :--- | :--- | :--- |
| **ADMIN** | Central Rail Audit Cell | `admin.central@railaudit.prototype.sample` | `Admin@2026` | `/admin/dashboard` |
| **PASSENGER** | Arjun Verma | `passenger.arjun@railaudit.prototype.sample` | `Passenger@2026` | `/passenger/dashboard` |
| **PASSENGER** | Priya Sharma | `passenger.priya@railaudit.prototype.sample` | `Passenger@2026` | `/passenger/dashboard` |
| **PASSENGER** | Deepak Mehta | `passenger.deepak@railaudit.prototype.sample` | `Passenger@2026` | `/passenger/dashboard` |
| **AUDITOR** | Insp. Rajesh Kumar | `auditor.rajesh@railaudit.prototype.sample` | `Auditor@2026` | `/auditor/dashboard` |
| **AUDITOR** | Officer Sunita Sen | `auditor.sunita@railaudit.prototype.sample` | `Auditor@2026` | `/auditor/dashboard` |

> [!TIP]
> The login interface includes a **"Fill Demo Creds"** shortcut that pre-populates credentials for whichever role tab is selected, facilitating fast testing without manual typing.

