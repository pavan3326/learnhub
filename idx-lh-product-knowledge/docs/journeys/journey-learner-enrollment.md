# Journey J1: Learner Enrollment & First Login

## Overview
A new learner is created by an admin, receives credentials, logs in, completes onboarding, and accesses their first course.

## Steps

### Step 1: Admin Creates User
- **Actor:** Admin
- **Screen:** `/admin/users` → "Add User" dialog
- **API:** `POST /api/admin/users`
- **Service:** `admin.ts`
- **Tables:** `users`
- **Result:** User record created with role=learner, temporary password

### Step 2: Admin Enrolls Learner in Product
- **Actor:** Admin
- **Screen:** `/admin/enrollments` → "Create Enrollment"
- **API:** `POST /api/admin/enrollments`
- **Service:** `admin.ts`
- **Tables:** `cms_product_enrollments`, `notifications`
- **Result:** Enrollment record created, notification sent

### Step 3: Learner Logs In
- **Actor:** Learner
- **Screen:** `/login`
- **API:** `POST /api/auth/login` → `GET /api/auth/me`
- **Service:** `auth.ts`
- **Tables:** `users`, `user_sessions`
- **Result:** Session created, redirected to dashboard

### Step 4: Onboarding Questionnaire (if configured)
- **Actor:** Learner
- **Screen:** Post-login questionnaire overlay
- **API:** `GET /api/questionnaires/onboarding` → `POST /api/questionnaires/:id/responses`
- **Service:** `questionnaires.ts`
- **Tables:** `cms_questionnaires`, `questionnaire_responses`
- **Result:** Profile enriched based on responses

### Step 5: Dashboard — Continue Learning
- **Actor:** Learner
- **Screen:** `/learn/dashboard`
- **API:** `GET /api/learner/dashboard`
- **Service:** `learner-core.ts`
- **Tables:** `cms_product_enrollments`, `cms_unit_progress`, `user_points`
- **Result:** Shows enrolled products, progress, recommendations

### Step 6: Access First Product
- **Actor:** Learner
- **Screen:** `/learn/product/:id`
- **API:** `GET /api/learner/products/:id`
- **Service:** `learner-core.ts`
- **Tables:** `cms_products`, `cms_product_modules`, `cms_module_units`, `cms_unit_progress`
- **Result:** Product view with module accordion, first unit accessible

## Sequence Diagram

```
Admin           Server          Database         Learner
  │                │                │               │
  │ POST /users    │                │               │
  │ ─────────────► │ INSERT users   │               │
  │                │ ──────────────►│               │
  │                │                │               │
  │ POST /enroll   │                │               │
  │ ─────────────► │ INSERT enrollment              │
  │                │ ──────────────►│               │
  │                │ INSERT notification            │
  │                │ ──────────────►│               │
  │                │                │               │
  │                │                │  POST /login  │
  │                │◄──────────────────────────────│
  │                │ CREATE session │               │
  │                │ ──────────────►│               │
  │                │ Set cookie ────────────────────►│
  │                │                │               │
  │                │                │  GET /dashboard│
  │                │◄──────────────────────────────│
  │                │ SELECT enrollments, progress   │
  │                │ ──────────────►│               │
  │                │ JSON ──────────────────────────►│
```
