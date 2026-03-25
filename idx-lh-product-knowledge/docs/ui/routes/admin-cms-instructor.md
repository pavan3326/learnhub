# Admin Console — Route & Screen Catalog

## Routes

| Route | Component File | Purpose |
|-------|---------------|---------|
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

# CMS Console — Route & Screen Catalog

## Routes

| Route | Component File | Purpose |
|-------|---------------|---------|
| `/cms` | `pages/cms/dashboard.tsx` | CMS dashboard: content stats, recent activity |
| `/cms/products` | `pages/cms/products.tsx` | Product list & CRUD |
| `/cms/products/:id` | `pages/cms/product-detail.tsx` | Product editor: modules, paths, taxonomy |
| `/cms/modules` | `pages/cms/modules.tsx` | Module list & CRUD |
| `/cms/modules/:id` | `pages/cms/module-detail.tsx` | Module editor: linked units |
| `/cms/units` | `pages/cms/units.tsx` | Unit list & CRUD |
| `/cms/units/:id/edit` | `pages/cms/unit-editor.tsx` | Block-level unit editor |
| `/cms/units/:id` | `pages/cms/unit-detail.tsx` | Unit detail & blocks |
| `/cms/paths` | `pages/cms/paths.tsx` | Learning path list |
| `/cms/paths/:id` | `pages/cms/path-detail.tsx` | Path editor: linked units |
| `/cms/assessments` | `pages/cms/assessments.tsx` | Assessment list |
| `/cms/assessments/:id` | `pages/cms/assessment-detail.tsx` | Assessment editor: questions, settings |
| `/cms/simstudio` | `pages/cms/simstudio.tsx` | Simulation studio |
| `/cms/certifications` | `pages/cms/certifications.tsx` | Certification management |
| `/cms/certifications/:id` | `pages/cms/certification-detail.tsx` | Cert rules & issuance |
| `/cms/badges` | `pages/cms/badges.tsx` | Badge management |
| `/cms/badges/analytics` | `pages/cms/badge-analytics.tsx` | Badge issuance analytics |
| `/cms/badges/:id` | `pages/cms/badge-detail.tsx` | Badge editor & rules |
| `/cms/media` | `pages/cms/media.tsx` | Media library & upload |
| `/cms/taxonomy` | `pages/cms/taxonomy.tsx` | Skills, topics, personas, FAQs, glossary |
| `/cms/audit-trail` | `pages/cms/audit-trail.tsx` | CMS activity audit log |
| `/cms/studio-import` | `pages/cms/studio-import.tsx` | Import from external studio |

# Instructor Console — Route & Screen Catalog

## Routes

| Route | Component File | Purpose |
|-------|---------------|---------|
| `/instructor/dashboard` | `pages/instructor/dashboard.tsx` | Instructor KPIs, active cohorts |
| `/instructor/cohorts` | `pages/instructor/cohorts.tsx` | Assigned cohorts list |
| `/instructor/cohorts/:id` | `pages/instructor/cohort-detail.tsx` | Cohort learners, progress |
| `/instructor/progress` | `pages/instructor/progress.tsx` | Learner progress tracking |
| `/instructor/insights` | `pages/instructor/insights.tsx` | Course analytics |
| `/instructor/grading` | `pages/instructor/grading.tsx` | Manual answer grading |
| `/instructor/announcements` | `pages/instructor/announcements.tsx` | Post/manage announcements |
| `/instructor/simulations/:id` | `pages/instructor/simulation-review.tsx` | Review simulation attempts |
