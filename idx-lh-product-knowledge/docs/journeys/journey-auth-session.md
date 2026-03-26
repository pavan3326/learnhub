# Journey J18: Authentication & Session Management

## Overview

A user logs into the platform, receives role-based access context, navigates to their authorized console(s), receives session timeout warnings, extends their session, and eventually logs out. This journey covers the full authentication lifecycle, session management, access control resolution, and public-facing endpoints (stats, banner).

## Consoles Involved

| Console | Role |
|---------|------|
| **All Consoles** | Login/logout/session applies to all |

## Steps

### Step 1: User Logs In

- **Actor:** Any user (admin, instructor, or learner)
- **Screen:** `/login` (public landing page)
- **API:** `POST /api/auth/login`
- **Request Body:**
```json
{
  "username": "sonal.mehta",
  "password": "SecureP@ss123"
}
```
- **Service:** `auth.ts`
- **Tables:** `users`, `session`
- **Business Logic:**
  1. Look up user by `username`
  2. `bcrypt.compare(password, users.passwordHash)` → 401 if mismatch
  3. Check `users.isActive` → 403 if deactivated ("Account is disabled")
  4. Update `users.lastLoginAt = now()`
  5. Create server-side session in `session` table (PostgreSQL store)
  6. Set `learnhub.sid` cookie (httpOnly, secure in production)
  7. Enforce concurrent session limit (default: 3, configurable via `session.max_concurrent` platform setting)
  8. Build and return `accessContext` (see Step 2)
- **Response (201):**
```json
{
  "id": "user_uuid",
  "username": "sonal.mehta",
  "email": "sonal@intellect.com",
  "name": "Sonal Mehta",
  "role": "learner",
  "isActive": true,
  "createdAt": "2025-01-15T10:00:00Z",
  "avatarUrl": "/uploads/avatars/sonal.jpg",
  "lastLoginAt": "2025-06-15T09:00:00Z",
  "accessContext": { "..." }
}
```
- **Rate Limiting:** 10 login attempts per 15-minute window
- **Result:** User authenticated with session cookie set

### Step 2: System Resolves Access Context

- **Actor:** System (automatic on login and `/api/auth/me`)
- **API:** `GET /api/auth/access-context` (also embedded in login response)
- **Service:** `auth.ts`
- **Tables:** `users`, `user_system_roles`, `user_org_assignments`, `product_content_roles`
- **Response:**
```json
{
  "systemRoles": ["bu_admin", "author"],
  "orgAssignment": {
    "organizationId": "org_uuid",
    "organizationName": "Intellect Global Services",
    "businessUnitId": "bu_uuid",
    "businessUnitName": "Wealth Management — APAC",
    "jobRole": "Advisor",
    "jobTitle": "Senior Wealth Advisor"
  },
  "entitlements": {
    "data": {
      "scope": "bu",
      "canManageUsers": true,
      "canManageContent": true
    },
    "features": ["quick_publish", "ai_content"]
  },
  "contentRoles": [
    { "productId": "product_uuid_1", "contentRole": "owner" },
    { "productId": "product_uuid_2", "contentRole": "author" }
  ]
}
```
- **Data Scope Resolution:**
  - `global` — user has `admin` system role → sees all data
  - `bu` — user has `bu_admin` → sees only their business unit's data
  - `own` — user has no admin role → sees only their own data
- **Console Access Derivation:**
  - **Admin Console:** Requires `admin` or `bu_admin` system role
  - **CMS Console:** Requires `admin`, `bu_admin`, `author` system role, or any content role
  - **Instructor Console:** Requires `instructor` system role or user `role = instructor`
  - **Learner Portal:** Available to all authenticated users
- **Result:** Client stores access context; navigation shows only authorized consoles

### Step 3: User Fetches Current Session Info

- **Actor:** Any authenticated user
- **Screen:** Session monitoring (background polling)
- **API:** `GET /api/auth/session-info`
- **Service:** `auth.ts`
- **Tables:** `session`, `platform_settings`
- **Response:**
```json
{
  "loginAt": 1718438400000,
  "lastActivity": 1718439600000,
  "idleTimeoutMs": 1800000,
  "absoluteTimeoutMs": 43200000,
  "warningBeforeMs": 300000
}
```
- **Business Logic:**
  - Passive route — does NOT update idle counter (prevents self-refreshing)
  - Reads timeout configuration from `platform_settings`:
    - `session.idle_timeout_minutes` (default: 30)
    - `session.absolute_timeout_hours` (default: 12)
    - `session.warning_before_minutes` (default: 5)
  - Client uses these values to show countdown timer
- **Result:** Client knows when to show timeout warning modal

### Step 4: User Receives Session Timeout Warning

- **Actor:** Client-side timer (no API call)
- **Screen:** Timeout warning modal overlay
- **Trigger:** `Date.now() - lastActivity > (idleTimeoutMs - warningBeforeMs)`
- **UI Elements:**
  - Countdown timer showing remaining seconds
  - "Stay Logged In" button → calls extend session
  - "Log Out" button → calls logout
- **Result:** User alerted before session expires

### Step 5: User Extends Session

- **Actor:** Any authenticated user
- **Screen:** Timeout warning modal → "Stay Logged In" button
- **API:** `POST /api/auth/extend-session`
- **Service:** `auth.ts`
- **Tables:** `session`
- **Business Logic:** Updates `session.lastActivity = Date.now()` to reset idle timer
- **Response:** `{ "success": true }`
- **Result:** Idle timer reset; user continues working

### Step 6: System Validates Authentication

- **Actor:** System (on every API request)
- **API:** Global middleware on all `/api/*` routes (except public routes)
- **Service:** `auth.ts` middleware
- **Business Logic:**
  1. Check `x-user-id` header (development mode) or session cookie
  2. Look up session in PostgreSQL session store
  3. Check absolute timeout: if `Date.now() - loginAt > absoluteTimeoutMs` → 401
  4. Check idle timeout: if `Date.now() - lastActivity > idleTimeoutMs` → 401
  5. If valid: update `lastActivity`, attach `userId` to request
  6. If invalid: destroy session, return 401
- **Public Routes (bypass auth):**
  - `GET /api/public/stats`
  - `GET /api/public/banner`
  - `POST /api/auth/login`
  - `GET /api/admin/health`
- **Result:** Request proceeds if authenticated; 401 if session expired

### Step 7: User Logs Out

- **Actor:** Any authenticated user
- **Screen:** User menu → "Log Out"
- **API:** `POST /api/auth/logout`
- **Service:** `auth.ts`
- **Tables:** `session`
- **Business Logic:**
  1. Destroys session in PostgreSQL
  2. Clears `learnhub.sid` cookie
  3. Logs audit event
- **Response:** `{ "success": true }`
- **Result:** User redirected to login page; session fully terminated

### Step 8: Client Logs Errors

- **Actor:** Client-side error boundary (automatic)
- **API:** `POST /api/client-errors`
- **Service:** `auth.ts`
- **Request Body:**
```json
{
  "message": "Uncaught TypeError: Cannot read property 'products' of undefined",
  "stack": "...",
  "url": "/learn/dashboard",
  "userAgent": "Mozilla/5.0 ...",
  "timestamp": "2025-06-15T09:15:00Z"
}
```
- **Business Logic:** Logs error to server console with user context for debugging
- **Result:** Client errors captured server-side for diagnostics

### Step 9: Public Users View Platform Stats

- **Actor:** Unauthenticated visitor
- **Screen:** Public landing page
- **API:** `GET /api/public/stats`
- **Auth:** None required
- **Response:**
```json
{
  "productAcademies": 12,
  "learningPaths": 8,
  "certifications": 5,
  "badgesEarned": 342,
  "activeLearners": 156,
  "activeNow": 42,
  "activeLastMonth": 128,
  "unitsCompleted": 2847
}
```
- **Tables:** `cms_products`, `cms_learning_paths`, `cms_certifications`, `issued_badges`, `users`, `session`, `cms_unit_progress`
- **Result:** Landing page displays platform metrics to attract new users

### Step 10: Public Users View System Banner

- **Actor:** Unauthenticated visitor
- **Screen:** Landing page top bar
- **API:** `GET /api/public/banner`
- **Auth:** None required
- **Response:**
```json
{
  "enabled": true,
  "message": "System maintenance scheduled for Sunday 2AM-4AM UTC",
  "type": "warning",
  "dismissible": true
}
```
- **Banner Types:** `info` (blue), `warning` (yellow), `error` (red), `success` (green)
- **Result:** System banner displayed across the top of the landing page

## Session Management Model

```
┌────────────────────────────────────────────────────────┐
│                    Session Lifecycle                     │
│                                                         │
│  Login ──► Session Created ──► Active (updating idle)   │
│                                    │                    │
│                    ┌───────────────┤                    │
│                    │               │                    │
│              Idle Warning    Normal Activity             │
│              (5 min before)  (idle resets)              │
│                    │               │                    │
│              ┌─────▼─────┐         │                    │
│              │ Extend?   │         │                    │
│              │ Yes → reset│         │                    │
│              │ No → expire│         │                    │
│              └───────────┘         │                    │
│                                    │                    │
│              Absolute Timeout (12h) │                    │
│              → Force logout         │                    │
│                                    │                    │
│  Logout ──► Session Destroyed ──► Cookie Cleared        │
└────────────────────────────────────────────────────────┘

Configurable via platform_settings:
  session.idle_timeout_minutes     = 30    (default)
  session.absolute_timeout_hours   = 12    (default)
  session.max_concurrent           = 3     (default)
  session.warning_before_minutes   = 5     (default)
```

## Sequence Diagram

```
User              Client             Server              Database
  │                 │                   │                   │
  │ Enter creds     │                   │                   │
  │ ───────────────►│ POST /login       │                   │
  │                 │ ─────────────────►│ bcrypt.compare()  │
  │                 │                   │ SELECT user       │
  │                 │                   │ ─────────────────►│
  │                 │                   │ UPDATE lastLogin  │
  │                 │                   │ ─────────────────►│
  │                 │                   │ INSERT session    │
  │                 │                   │ ─────────────────►│
  │                 │ ◄─────────────────│ Set-Cookie: sid   │
  │                 │ Store accessContext                   │
  │                 │                   │                   │
  │                 │ (poll every 60s)  │                   │
  │                 │ GET /session-info │                   │
  │                 │ ─────────────────►│ (passive, no idle update)
  │                 │ ◄─────────────────│ { timeouts }     │
  │                 │                   │                   │
  │                 │ (idle approaching)│                   │
  │                 │ Show timeout modal│                   │
  │ Click "Stay"    │                   │                   │
  │ ───────────────►│ POST /extend      │                   │
  │                 │ ─────────────────►│ UPDATE lastActivity│
  │                 │                   │ ─────────────────►│
  │                 │ ◄─────────────────│ { success }      │
  │                 │                   │                   │
  │ Click "Log Out" │                   │                   │
  │ ───────────────►│ POST /logout      │                   │
  │                 │ ─────────────────►│ DELETE session   │
  │                 │                   │ ─────────────────►│
  │                 │ ◄─────────────────│ Clear-Cookie     │
  │                 │ Redirect /login   │                   │
```

## Tables Involved

| Table | Purpose |
|-------|---------|
| `users` | User credentials (passwordHash), isActive, lastLoginAt |
| `session` | Server-side session store (userId, loginAt, lastActivity) |
| `user_system_roles` | System role assignments for access context |
| `user_org_assignments` | Org/BU assignments for data scoping |
| `product_content_roles` | CMS content roles for access context |
| `platform_settings` | Session timeout configuration |
| `audit_logs` | Login/logout audit events |
