# ADMIN — Architecture

> Internal design, dependencies, and data flow for the Admin module.

## Module Identity

- **File:** `server/modules/admin.ts`
- **Role:** Admin console backend — user management, organizations, enrollments, reports, audit

## Dependencies

| Dependency | Purpose |
|-----------|---------|
| `storage.ts` | User CRUD, enrollment management, org hierarchy queries |
| `audit.ts` | Log all admin actions to audit trail |
| `email-service.ts` | Send enrollment/password-reset notifications |

## Database Tables

| Table | Usage |
|-------|-------|
| `users` | User account CRUD |
| `organizations` | Organization hierarchy |
| `business_units` | Business unit subdivision |
| `user_org_assignments` | User ↔ Org/BU mapping |
| `user_system_roles` | System role assignments |
| `cohorts` | Cohort definitions |
| `cohort_members` | Cohort membership |
| `cohort_instructors` | Cohort instructor assignments |
| `enrollments` | Legacy course enrollments |
| `cms_product_enrollments` | Product enrollment records |
| `audit_log` | Audit trail |
| `activity_events` | User activity events |
| `platform_settings` | Key-value platform settings |

## Data Flow

```
Admin Console UI
    │
    ├── User CRUD → storage.ts → users table → audit.ts → audit_log
    ├── Org Management → storage.ts → organizations/business_units → audit_log
    ├── Enrollment → storage.ts → cms_product_enrollments → email-service.ts
    ├── Cohort Mgmt → storage.ts → cohorts/cohort_members
    ├── Reports → aggregate queries → activity_events, enrollments, progress tables
    └── Settings → storage.ts → platform_settings
```

## Design Patterns

- **Audit-first:** Every mutation logs to `audit_log` before returning
- **Role-gated:** All endpoints require `admin` system role via `requireSystemRole` middleware
- **Pagination:** List endpoints support `page`, `limit`, `search`, `filter` query params
- **CSV bulk ops:** User import/export uses streaming CSV parsing
- **Org hierarchy:** Organizations → Business Units → User Assignments (3-level hierarchy)
