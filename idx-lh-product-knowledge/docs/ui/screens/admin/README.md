# Admin Console — Screen Documentation

> 24 routes | Role: `admin` | Prefix: `/admin/*`

## Routes

| Route | Component | Purpose |
|-------|-----------|---------|
| `/admin/dashboard` | `pages/admin/dashboard.tsx` | KPIs: total users, active, enrollments, completion rates |
| `/admin/users` | `pages/admin/users.tsx` | User list with search, filter, CRUD |
| `/admin/users/bulk-import` | `pages/admin/bulk-import.tsx` | CSV bulk user import |
| `/admin/roles` | `pages/admin/roles.tsx` | Role management |
| `/admin/organizations` | `pages/admin/organizations.tsx` | Organization hierarchy |
| `/admin/business-units` | `pages/admin/business-units.tsx` | Business unit management |
| `/admin/user-org-assignments` | `pages/admin/user-org-assignments.tsx` | Map users to orgs/BUs |
| `/admin/system-roles` | `pages/admin/system-roles.tsx` | System role definitions |
| `/admin/content-roles` | `pages/admin/content-roles.tsx` | CMS content roles |
| `/admin/console-access` | `pages/admin/console-access.tsx` | Console access management |
| `/admin/cohorts` | `pages/admin/cohorts.tsx` | Cohort list & management |
| `/admin/cohorts/:id` | `pages/admin/cohort-detail.tsx` | Cohort members, courses, progress |
| `/admin/courses` | `pages/admin/courses.tsx` | Course governance |
| `/admin/courses/:id` | `pages/admin/course-detail.tsx` | Course detail management |
| `/admin/enrollments` | `pages/admin/enrollments.tsx` | Enrollment management |
| `/admin/reports` | `pages/admin/reports.tsx` | Report generation |
| `/admin/notifications` | `pages/admin/notifications.tsx` | Notification templates & broadcast |
| `/admin/integrations` | `pages/admin/integrations.tsx` | System integrations config |
| `/admin/audit` | `pages/admin/audit.tsx` | Audit log viewer |
| `/admin/learner-activity` | `pages/admin/learner-activity.tsx` | Activity event log |
| `/admin/adoption` | `pages/admin/adoption.tsx` | Platform adoption metrics |
| `/admin/feedback` | `pages/admin/feedback.tsx` | Collected feedback/NPS |
| `/admin/guide` | `pages/admin/guide.tsx` | Admin user guide |
| `/admin/settings` | `pages/admin/settings.tsx` | Platform settings |

## Key Screens

### Dashboard (`/admin/dashboard`)
- **Summary cards**: total users, active learners, enrollment count, completion rate
- **Role distribution** chart
- **Recent activity** feed
- **System health** indicators

### User Management (`/admin/users`)
- **Data table**: sortable, filterable, searchable
- **Inline actions**: edit, deactivate, reset password
- **Bulk import** button → CSV upload wizard
- **Export** button → CSV download

### Organization Hierarchy (`/admin/organizations`)
- **Tree view**: organizations → business units → users
- **CRUD dialogs** for each level
- **User assignment** panel

## Navigation Menu

```
📊 Dashboard           → /admin/dashboard
👤 Users               → /admin/users
🏢 Organizations       → /admin/organizations
🏬 Business Units      → /admin/business-units
👥 Cohorts             → /admin/cohorts
📚 Courses             → /admin/courses
📝 Enrollments         → /admin/enrollments
📊 Reports             → /admin/reports
🔔 Notifications       → /admin/notifications
🔗 Integrations        → /admin/integrations
📋 Audit Logs          → /admin/audit
📈 Adoption            → /admin/adoption
💬 Feedback            → /admin/feedback
⚙️ Settings            → /admin/settings
```
