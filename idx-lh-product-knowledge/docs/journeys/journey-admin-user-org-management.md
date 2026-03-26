# Journey J11: Admin User & Organization Management

## Overview

An admin provisions the organizational structure (organizations, business units), creates and manages users (individually or via bulk import), assigns system roles and content roles, configures console access, and maintains data scoping to ensure multi-tenant isolation.

## Consoles Involved

| Console | Role |
|---------|------|
| **Admin Console** | All steps |

## Steps

### Step 1: Admin Creates Organization

- **Actor:** Admin
- **Screen:** `/admin/organizations`
- **API:** `POST /api/admin/organizations`
- **Request Body:**
```json
{
  "orgKey": "intellect-global",
  "name": "Intellect Global Services",
  "description": "Parent organization for all regional business units"
}
```
- **Service:** `admin.ts`
- **Tables:** `organizations`
- **Auth:** System role `admin` required
- **Validation:** `orgKey` and `name` required; `orgKey` must be unique
- **Result:** Organization created with auto-generated `orgId`

### Step 2: Admin Creates Business Units Under Organization

- **Actor:** Admin
- **Screen:** `/admin/business-units`
- **API:** `POST /api/admin/business-units`
- **Request Body:**
```json
{
  "orgId": "org_uuid",
  "buKey": "wealth-apac",
  "name": "Wealth Management — APAC",
  "description": "Asia-Pacific wealth advisory division"
}
```
- **Service:** `admin.ts`
- **Tables:** `business_units`
- **Auth:** System role `admin` required
- **Result:** Business unit linked to parent organization

### Step 3: Admin Creates Individual User

- **Actor:** Admin
- **Screen:** `/admin/users` → "Add User" dialog
- **API:** `POST /api/admin/users`
- **Request Body:**
```json
{
  "name": "Sonal Mehta",
  "email": "sonal@intellect.com",
  "username": "sonal.mehta",
  "password": "SecureP@ss123",
  "role": "learner"
}
```
- **Service:** `admin.ts`
- **Tables:** `users`
- **Auth:** System role `admin` required
- **Validation:**
  - All fields required
  - Username uniqueness check → 400 if duplicate
  - Password hashed with bcrypt (10 rounds)
- **Side Effects:**
  - Welcome email sent via email service
  - In-app welcome notification created
  - Audit log entry: `create_user`
- **Result:** User created with `isActive: true`, default role assigned

### Step 4: Admin Bulk Imports Users from CSV

- **Actor:** Admin
- **Screen:** `/admin/users/bulk-import`
- **API:** `POST /api/admin/bulk-import-user` (called per row) or `POST /api/admin/import/users`
- **CSV Template:** `bulk-user-template.csv`
```
username,email,name,password,orgKey,buKey,jobRole,jobTitle
manish.k,manish@intellect.com,Manish Kumar,Welcome123,intellect-global,wealth-apac,Advisor,Senior Wealth Advisor
```
- **Service:** `admin.ts`
- **Tables:** `users`, `user_org_assignments`
- **Business Logic Per Row:**
  1. Validate required fields (username, email, name, password)
  2. Check username & email uniqueness → skip/error if duplicate
  3. Hash password (bcrypt)
  4. Create user with role `learner`
  5. If `orgKey` provided → look up organization by key
  6. If `buKey` provided → look up business unit by key under that org
  7. Create `user_org_assignments` entry with `isPrimary: true`
- **Result:** Batch of users created with org assignments

### Step 5: Admin Assigns User to Organization & Business Unit

- **Actor:** Admin
- **Screen:** `/admin/user-org-assignments`
- **API:** `POST /api/admin/user-org-assignments`
- **Request Body:**
```json
{
  "userId": "user_uuid",
  "orgId": "org_uuid",
  "businessUnitId": "bu_uuid",
  "productId": null,
  "jobRole": "Advisor",
  "jobTitle": "Senior Wealth Advisor",
  "isPrimary": true
}
```
- **Service:** `admin.ts`
- **Tables:** `user_org_assignments`
- **Auth:** System role `admin` required
- **Impact:** Controls data scoping — users with `bu_admin` role see only their BU's data
- **Result:** User assigned to org/BU with job metadata

### Step 6: Admin Assigns System Roles

- **Actor:** Admin
- **Screen:** `/admin/system-roles`
- **API:** `POST /api/admin/users/:userId/system-roles`
- **Request Body:**
```json
{
  "systemRole": "bu_admin"
}
```
- **Service:** `admin.ts`
- **Tables:** `user_system_roles`
- **Auth:** System role `admin` required
- **Available System Roles:**
  - `admin` — Full platform access, global data scope
  - `bu_admin` — Business unit scoped administration
  - `author` — CMS content creation access
  - `instructor` — Instructor console access
- **Result:** User granted system-level capabilities

### Step 7: Admin Assigns Content Roles

- **Actor:** Admin
- **Screen:** `/admin/content-roles`
- **API:** `POST /api/admin/content-roles`
- **Request Body:**
```json
{
  "userId": "user_uuid",
  "productId": "product_uuid",
  "contentRole": "author"
}
```
- **Service:** `cms-workflow.ts`
- **Tables:** `product_content_roles`
- **Auth:** System role `admin` required
- **Available Content Roles:** `owner`, `approver`, `publisher`, `author`, `editor`, `reviewer`, `viewer`
- **Capabilities per Role:**
  - `owner`: All permissions including role assignment
  - `approver`: canReview + canApprove
  - `publisher`: canReview + canPublish
  - `author`: canCreate + canEdit
  - `editor`: canEdit only
  - `reviewer`: canReview only
  - `viewer`: Read-only access
- **Impact:** Controls which products the user can see/edit in CMS console
- **Result:** User can access specific product in CMS with role-appropriate capabilities

### Step 8: Admin Configures Console Access

- **Actor:** Admin
- **Screen:** `/admin/console-access`
- **API:** `GET /api/admin/console-access-matrix`
- **Service:** `admin.ts`
- **Tables:** `user_system_roles`, `product_content_roles`
- **Logic:** Console access is derived from system roles:
  - **Admin Console** — requires `admin` or `bu_admin` system role
  - **CMS Console** — requires `admin`, `bu_admin`, or `author` system role, or any content role
  - **Instructor Console** — requires `instructor` system role or user role `instructor`
  - **Learner Portal** — available to all authenticated users
- **Result:** Admin views and verifies the access matrix for all users

### Step 9: Admin Manages User Lifecycle

- **Actor:** Admin
- **Screen:** `/admin/users/:id`
- **Operations:**
  - **Reset Password:** `POST /api/admin/users/:id/reset-password` → body `{ "newPassword": "..." }` → bcrypt hash → audit (severity: warning)
  - **Deactivate User:** `POST /api/admin/users/:id/deactivate` → sets `isActive: false` → user cannot log in → audit (severity: warning)
  - **Update Profile:** `PUT /api/admin/users/:id` → update name, email, role, isActive
  - **View Activity:** `GET /api/admin/users/:userId/activity-summary` → login history, completion stats
- **Tables:** `users`, `audit_logs`
- **Result:** User account managed throughout lifecycle

### Step 10: Admin Exports User Data

- **Actor:** Admin
- **Screen:** `/admin/users` → "Export" button
- **API:** `GET /api/admin/export/users`
- **Service:** `admin.ts`
- **Format:** CSV download with columns: name, email, username, role, isActive, createdAt, lastLoginAt, orgName, buName
- **Result:** CSV file downloaded for external reporting

## Data Scoping Model

```
┌─────────────────────────────────────────────────────┐
│  Admin (system role: admin)                         │
│  data.scope = "global"                              │
│  → See ALL users, ALL products, ALL enrollments     │
├─────────────────────────────────────────────────────┤
│  BU Admin (system role: bu_admin)                   │
│  data.scope = "bu"                                  │
│  → See only users/data in own Business Unit         │
├─────────────────────────────────────────────────────┤
│  Author (system role: author)                       │
│  data.scope = "own"                                 │
│  → See only products where assigned a content role  │
└─────────────────────────────────────────────────────┘
```

## Sequence Diagram

```
Admin           Server              Database           Email Service
  │                │                   │                   │
  │ POST /organizations               │                   │
  │ ──────────────►│ INSERT org        │                   │
  │                │ ─────────────────►│                   │
  │                │                   │                   │
  │ POST /business-units              │                   │
  │ ──────────────►│ INSERT BU         │                   │
  │                │ ─────────────────►│                   │
  │                │                   │                   │
  │ POST /users    │                   │                   │
  │ ──────────────►│ bcrypt(password)  │                   │
  │                │ INSERT user       │                   │
  │                │ ─────────────────►│                   │
  │                │ Send welcome email─────────────────── │
  │                │                   │                   │
  │ POST /user-org-assignments        │                   │
  │ ──────────────►│ INSERT assignment │                   │
  │                │ ─────────────────►│                   │
  │                │                   │                   │
  │ POST /system-roles                │                   │
  │ ──────────────►│ INSERT role       │                   │
  │                │ ─────────────────►│                   │
  │                │                   │                   │
  │ POST /content-roles               │                   │
  │ ──────────────►│ INSERT role       │                   │
  │                │ ─────────────────►│                   │
```

## Tables Involved

| Table | Purpose |
|-------|---------|
| `users` | User accounts with credentials and profile |
| `organizations` | Top-level organizational entities |
| `business_units` | Sub-divisions under organizations |
| `user_org_assignments` | Maps users to orgs/BUs with job metadata |
| `user_system_roles` | System-level role grants (admin, bu_admin, author, instructor) |
| `product_content_roles` | Per-product CMS role grants (owner through viewer) |
| `audit_logs` | All administrative actions logged |
| `notifications` | Welcome and system notifications |
