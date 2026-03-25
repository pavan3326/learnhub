# Service: ADMIN

**File:** `server/modules/admin.ts`
**Identity:** Admin console — user management, organizations, enrollments, reports, audit

## Controllers / Endpoints (~68 endpoints)

### User Management
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/users` | List users (paginated, filtered) |
| POST | `/api/admin/users` | Create user |
| PUT | `/api/admin/users/:id` | Update user |
| DELETE | `/api/admin/users/:id` | Deactivate user |
| POST | `/api/admin/users/bulk-import` | CSV bulk import |
| GET | `/api/admin/users/:id/enrollments` | Get user's enrollments |

### Organizations & Business Units
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/organizations` | List organizations |
| POST | `/api/admin/organizations` | Create organization |
| GET | `/api/admin/business-units` | List business units |
| POST | `/api/admin/business-units` | Create business unit |
| GET | `/api/admin/user-org-assignments` | Get user-org mappings |
| POST | `/api/admin/user-org-assignments` | Assign user to org/BU |

### Enrollments & Cohorts
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/enrollments` | List enrollments |
| POST | `/api/admin/enrollments` | Create enrollment |
| GET | `/api/admin/cohorts` | List cohorts |
| POST | `/api/admin/cohorts` | Create cohort |
| GET | `/api/admin/cohorts/:id` | Get cohort detail |

### Reports & Analytics
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/dashboard` | Dashboard KPIs |
| GET | `/api/admin/reports/adoption` | Adoption metrics |
| GET | `/api/admin/reports/learner-activity` | Activity logs |
| GET | `/api/admin/audit-log` | Audit trail |

## Dependencies

- **storage.ts** — user CRUD, enrollment management, org hierarchy
- **audit.ts** — log all admin actions
- **email-service.ts** — send enrollment notifications
- **Tables:** `users`, `organizations`, `business_units`, `user_org_assignments`, `cohorts`, `cohort_members`, `cohort_instructors`, `enrollments`, `audit_log`, `activity_events`
