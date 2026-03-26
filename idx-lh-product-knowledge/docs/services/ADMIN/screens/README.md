# ADMIN — Screen Mappings

> Admin console screens that consume this service's endpoints.

## Route → Screen → API

| Route | Screen | Key Endpoints |
|-------|--------|--------------|
| `/admin/dashboard` | Dashboard KPIs | `GET /api/admin/stats`, `GET /api/admin/role-counts`, `GET /api/admin/pulse-stats` |
| `/admin/users` | User list with CRUD | `GET /api/admin/users`, `POST /api/admin/users`, `PUT /api/admin/users/:id` |
| `/admin/users/bulk-import` | CSV bulk import | `POST /api/admin/bulk-import-user` |
| `/admin/organizations` | Org hierarchy | `GET/POST/PUT/DELETE /api/admin/organizations` |
| `/admin/business-units` | BU management | `GET/POST/PUT/DELETE /api/admin/business-units` |
| `/admin/user-org-assignments` | User-org mapping | `GET/POST/PUT/DELETE /api/admin/user-org-assignments` |
| `/admin/cohorts` | Cohort management | `GET/POST /api/admin/cohorts` |
| `/admin/cohorts/:id` | Cohort detail | `GET /api/admin/cohorts/:id`, `POST /api/admin/cohorts/:id/members` |
| `/admin/courses` | Course governance | `GET /api/admin/courses` |
| `/admin/enrollments` | Enrollment management | `GET/POST /api/admin/enrollments` |
| `/admin/reports` | Report generation | `GET /api/reports/analytics`, `GET /api/reports/user-progress/:userId` |
| `/admin/notifications` | Notification management | `POST /api/admin/notifications/broadcast` |
| `/admin/audit` | Audit log viewer | `GET /api/admin/audit-logs` |
| `/admin/adoption` | Adoption metrics | `GET /api/admin/adoption/overview`, `GET /api/admin/adoption/learners` |
| `/admin/feedback` | Feedback analytics | `GET /api/admin/feedback/nps-stats` |
| `/admin/settings` | Platform settings | `GET/PUT /api/admin/platform-settings` |
| `/admin/roles` | Role management | `GET /api/admin/system-roles`, `GET /api/admin/job-roles` |
| `/admin/console-access` | Access matrix | `GET /api/admin/console-access-matrix` |
| `/admin/content-roles` | CMS content roles | `GET /api/admin/content-roles` |
