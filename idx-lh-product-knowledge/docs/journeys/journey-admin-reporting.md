# Journey J9: Admin Reporting & Analytics

## Overview
An admin accesses system-wide analytics, reviews user activity, monitors enrollment health, audits content changes, and exports reports.

## Steps

### Step 1: Admin Opens Dashboard
- **Actor:** Admin
- **Screen:** `/admin/dashboard`
- **API:** `GET /api/admin/dashboard`
- **Service:** `admin.ts`
- **Tables:** `users`, `cms_product_enrollments`, `assessment_attempts`, `cms_unit_progress`
- **Result:** KPIs — total users, active learners, completion rates, recent activity

### Step 2: User Analytics
- **Actor:** Admin
- **Screen:** `/admin/users`
- **API:** `GET /api/admin/users` (with filters)
- **Service:** `admin.ts`
- **Tables:** `users`, `organizations`
- **Result:** User list with role, org, last active, enrollment count

### Step 3: Drill Into User Detail
- **Actor:** Admin
- **Screen:** `/admin/users/:id`
- **API:** `GET /api/admin/users/:id` + progress/badges/certs
- **Service:** `admin.ts`
- **Tables:** `users`, `cms_unit_progress`, `user_badges`, `user_certificates`, `assessment_attempts`
- **Result:** Full user profile with learning history, credentials, attempt history

### Step 4: Enrollment Reports
- **Actor:** Admin
- **Screen:** `/admin/enrollments`
- **API:** `GET /api/admin/enrollments`
- **Service:** `admin.ts`
- **Tables:** `cms_product_enrollments`
- **Result:** Enrollment trends, by product, by org, active vs expired

### Step 5: Feedback & NPS Review
- **Actor:** Admin
- **Screen:** `/admin/feedback`
- **API:** `GET /api/admin/feedback/nps-stats` + `GET /api/admin/feedback/unit-feedback` + `GET /api/admin/feedback/course-surveys`
- **Service:** `feedback.ts`
- **Tables:** `nps_responses`, `unit_feedback`, `course_surveys`
- **Result:** NPS score, unit ratings, survey aggregates

### Step 6: Content Audit Log
- **Actor:** Admin
- **Screen:** `/admin/audit` or `/cms/audit-logs`
- **API:** `GET /api/cms/audit-logs`
- **Service:** `cms-workflow.ts`
- **Tables:** `cms_audit_logs`
- **Result:** Who changed what content, when, and what the change was

### Step 7: Broadcast Notification
- **Actor:** Admin
- **Screen:** `/admin/notifications`
- **API:** `POST /api/admin/notifications/broadcast`
- **Service:** `notifications.ts`
- **Tables:** `notifications`
- **Result:** System-wide or targeted notification sent

## Sequence Diagram

```
Admin           Server              Database
  │                │                   │
  │ GET /dashboard │                   │
  │ ──────────────►│ AGGREGATE stats   │
  │                │ ─────────────────►│
  │ ◄──────────────│ { kpis }         │
  │                │                   │
  │ GET /users     │                   │
  │ ──────────────►│ SELECT + filters  │
  │                │ ─────────────────►│
  │ ◄──────────────│ [ users... ]     │
  │                │                   │
  │ GET /nps-stats │                   │
  │ ──────────────►│ AGGREGATE nps     │
  │                │ ─────────────────►│
  │ ◄──────────────│ { promoters, detractors }
  │                │                   │
  │ GET /audit-logs│                   │
  │ ──────────────►│ SELECT logs       │
  │                │ ─────────────────►│
  │ ◄──────────────│ [ logs... ]      │
```
