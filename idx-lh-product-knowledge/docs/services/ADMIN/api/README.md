# ADMIN — API Reference

> **Module:** `server/modules/admin.ts`
> **Total Endpoints:** ~62
> **Auth:** All require `admin` role

## Dashboard & Analytics

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/stats` | Dashboard summary |
| GET | `/api/admin/role-counts` | User role distribution |
| GET | `/api/admin/health` | System health check |
| GET | `/api/admin/analytics` | Detailed analytics |
| GET | `/api/admin/pulse-stats` | Pulse metrics |
| GET | `/api/admin/adoption/overview` | Adoption overview |
| GET | `/api/admin/adoption/learners` | Learner adoption list |
| GET | `/api/admin/adoption/learners/:userId` | Learner adoption detail |

## User Management

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/users` | List all users (paginated, filtered) |
| POST | `/api/admin/users` | Create user |
| PUT | `/api/admin/users/:id` | Update user |
| POST | `/api/admin/users/:id/reset-password` | Reset password |
| POST | `/api/admin/users/:id/deactivate` | Deactivate user |
| PUT | `/api/users/:id/profile` | Update own profile |
| POST | `/api/users/:id/avatar` | Upload avatar |
| POST | `/api/users/:id/change-password` | Change own password |

## Cohort Management

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/cohorts` | List cohorts |
| POST | `/api/admin/cohorts` | Create cohort |
| GET | `/api/admin/cohorts/:id` | Cohort detail |
| POST | `/api/admin/cohorts/:id/members` | Add members |

## Course Management

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/courses` | List courses |
| GET | `/api/admin/courses/:id` | Course detail |
| PUT | `/api/admin/courses/:id` | Update course |

## Enrollment Management

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/enrollments` | List enrollments |
| POST | `/api/admin/enrollments` | Create enrollment |
| GET | `/api/admin/product-enrollment-stats` | Course enrollment stats |

## Organization & Business Units

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/organizations` | List orgs |
| GET | `/api/admin/organizations/:orgId` | Org detail |
| POST | `/api/admin/organizations` | Create org |
| PUT | `/api/admin/organizations/:orgId` | Update org |
| DELETE | `/api/admin/organizations/:orgId` | Delete org |
| GET | `/api/admin/business-units` | List BUs |
| GET | `/api/admin/business-units/:buId` | BU detail |
| POST | `/api/admin/business-units` | Create BU |
| PUT | `/api/admin/business-units/:buId` | Update BU |
| DELETE | `/api/admin/business-units/:buId` | Delete BU |
| GET | `/api/admin/user-org-assignments` | List assignments |
| POST | `/api/admin/user-org-assignments` | Assign user |
| PUT | `/api/admin/user-org-assignments/:assignmentId` | Update |
| DELETE | `/api/admin/user-org-assignments/:assignmentId` | Delete |

## Roles & Access

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/job-roles` | List job roles |
| GET | `/api/admin/system-roles` | List system roles |
| GET | `/api/admin/users/:userId/system-roles` | User roles |
| POST | `/api/admin/users/:userId/system-roles` | Assign role |
| DELETE | `/api/admin/users/:userId/system-roles/:role` | Revoke role |
| GET | `/api/admin/console-access-matrix` | Access matrix |
| GET | `/api/admin/content-roles` | Content role assignments |

## Settings & Audit

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/platform-settings` | All settings |
| PUT | `/api/admin/platform-settings` | Update settings |
| GET | `/api/admin/audit-logs` | Audit trail |
| GET | `/api/admin/audit-logs/:logId` | Audit log detail |
| POST | `/api/admin/audit-logs` | Create log |
| GET | `/api/admin/activity-events` | Activity logs |
| GET | `/api/admin/users/:userId/activity-summary` | User activity |
| POST | `/api/admin/activity-events` | Log activity |
| GET | `/api/admin/activity-insights` | Insights |

## Import / Export

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/export/users` | Export users CSV |
| GET | `/api/admin/export/enrollments` | Export enrollments CSV |
| POST | `/api/admin/import/users` | Import users |
| POST | `/api/admin/bulk-import-user` | Bulk import CSV |

## Search & Reports

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/search` | Global search |
| GET | `/api/search/suggestions` | Search suggestions |
| GET | `/api/reports/user-progress/:userId` | User progress report |
| GET | `/api/reports/analytics` | Analytics report |

## Assessment & Credentials Admin

| Method | Path | Purpose |
|--------|------|---------|
| DELETE | `/api/admin/assessment-attempts/:attemptId` | Delete attempt |
| GET | `/api/admin/assessment-attempts` | List attempts |
| POST | `/api/admin/credentials/backfill` | Backfill credentials |
