# LearnHub — API Endpoint Registry

> Complete catalog of all REST API endpoints across 21 server modules.
> Total: **~290 endpoints** (excluding duplicates in routes-original.ts)

---

## Endpoint Count by Module

| Module | Endpoints | Auth | Primary Role |
|--------|:---------:|:----:|-------------|
| admin | 62 | Yes | admin |
| cms-content | 60 | Mixed | author |
| cms-taxonomy | 24 | Mixed | author |
| cms-credentials | 25 | Mixed | author |
| cms-assessments | 16 | Mixed | author |
| cms-paths | 13 | Mixed | author |
| cms-workflow | 17 | Mixed | author/admin |
| cms-media | 11 | Mixed | author |
| cms-ai | 9 | Yes | author |
| auth | 10 | Mixed | public/auth |
| learner-core | 10 | Yes | learner |
| learner-progress | 12 | Mixed | learner |
| learner-engagement | 14 | Mixed | learner |
| instructor | 9 | Yes | instructor |
| notifications | 11 | Mixed | admin/user |
| feedback | 15 | Mixed | admin/user |
| forums | 11 | Mixed | user |
| scorm | 6 | Mixed | author |
| simulations | 16 | Mixed | instructor |
| questionnaires | 8 | Mixed | author |
| studio | 4 | Yes | author |

---

## AUTH (`server/modules/auth.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| POST | `/api/client-errors` | Report client-side error | No | — |
| GET | `/api/public/stats` | Landing page stats | No | — |
| GET | `/api/public/banner` | System banner | No | — |
| POST | `/api/auth/login` | Authenticate user | No | — |
| GET | `/api/auth/me` | Current authenticated user | Yes | — |
| POST | `/api/auth/logout` | End session | Yes | — |
| GET | `/api/auth/session-info` | Session timeout config | Yes | — |
| POST | `/api/auth/extend-session` | Refresh session | Yes | — |
| GET | `/api/auth/access-context` | User role/permissions context | Yes | — |
| GET | `/api/auth/authorable-products` | Products user can author | Yes | author |

---

## ADMIN (`server/modules/admin.ts`)

### Dashboard & Analytics
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/admin/stats` | Dashboard summary | Yes | admin |
| GET | `/api/admin/role-counts` | User role distribution | Yes | admin |
| GET | `/api/admin/health` | System health check | Yes | admin |
| GET | `/api/admin/analytics` | Detailed analytics | Yes | admin |
| GET | `/api/admin/pulse-stats` | Pulse metrics | Yes | admin |
| GET | `/api/admin/adoption/overview` | Adoption overview | Yes | admin |
| GET | `/api/admin/adoption/learners` | Learner adoption list | Yes | admin |
| GET | `/api/admin/adoption/learners/:userId` | Learner adoption detail | Yes | admin |

### User Management
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/admin/users` | List all users | Yes | admin |
| POST | `/api/admin/users` | Create user | Yes | admin |
| PUT | `/api/admin/users/:id` | Update user | Yes | admin |
| POST | `/api/admin/users/:id/reset-password` | Reset password | Yes | admin |
| POST | `/api/admin/users/:id/deactivate` | Deactivate user | Yes | admin |
| PUT | `/api/users/:id/profile` | Update own profile | Yes | — |
| POST | `/api/users/:id/avatar` | Upload avatar | Yes | — |
| POST | `/api/users/:id/change-password` | Change own password | Yes | — |

### Cohort Management
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/admin/cohorts` | List cohorts | Yes | admin |
| POST | `/api/admin/cohorts` | Create cohort | Yes | admin |
| GET | `/api/admin/cohorts/:id` | Cohort detail | Yes | admin |
| POST | `/api/admin/cohorts/:id/members` | Add members | Yes | admin |

### Course Management
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/admin/courses` | List courses | Yes | admin |
| GET | `/api/admin/courses/:id` | Course detail | Yes | admin |
| PUT | `/api/admin/courses/:id` | Update course | Yes | admin |

### Enrollment Management
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/admin/enrollments` | List enrollments | Yes | admin |
| POST | `/api/admin/enrollments` | Create enrollment | Yes | admin |
| GET | `/api/admin/product-enrollment-stats` | Course enrollment stats | Yes | admin |

### Organization & Business Units
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/admin/organizations` | List orgs | Yes | admin |
| GET | `/api/admin/organizations/:orgId` | Org detail | Yes | admin |
| POST | `/api/admin/organizations` | Create org | Yes | admin |
| PUT | `/api/admin/organizations/:orgId` | Update org | Yes | admin |
| DELETE | `/api/admin/organizations/:orgId` | Delete org | Yes | admin |
| GET | `/api/admin/business-units` | List BUs | Yes | admin |
| GET | `/api/admin/business-units/:buId` | BU detail | Yes | admin |
| POST | `/api/admin/business-units` | Create BU | Yes | admin |
| PUT | `/api/admin/business-units/:buId` | Update BU | Yes | admin |
| DELETE | `/api/admin/business-units/:buId` | Delete BU | Yes | admin |
| GET | `/api/admin/user-org-assignments` | List assignments | Yes | admin |
| POST | `/api/admin/user-org-assignments` | Assign user | Yes | admin |
| PUT | `/api/admin/user-org-assignments/:assignmentId` | Update | Yes | admin |
| DELETE | `/api/admin/user-org-assignments/:assignmentId` | Delete | Yes | admin |

### Roles & Access
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/admin/job-roles` | List job roles | Yes | admin |
| GET | `/api/admin/system-roles` | List system roles | Yes | admin |
| GET | `/api/admin/users/:userId/system-roles` | User roles | Yes | admin |
| POST | `/api/admin/users/:userId/system-roles` | Assign role | Yes | admin |
| DELETE | `/api/admin/users/:userId/system-roles/:role` | Revoke role | Yes | admin |
| GET | `/api/admin/console-access-matrix` | Access matrix | Yes | admin |

### Settings & Audit
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/admin/platform-settings` | All settings | Yes | admin |
| PUT | `/api/admin/platform-settings` | Update settings | Yes | admin |
| GET | `/api/admin/audit-logs` | Audit trail | Yes | admin |
| GET | `/api/admin/audit-logs/:logId` | Audit log detail | Yes | admin |
| POST | `/api/admin/audit-logs` | Create log | Yes | admin |
| GET | `/api/admin/activity-events` | Activity logs | Yes | admin |
| GET | `/api/admin/users/:userId/activity-summary` | User activity | Yes | admin |
| POST | `/api/admin/activity-events` | Log activity | Yes | admin |
| GET | `/api/admin/activity-insights` | Insights | Yes | admin |

### Import / Export
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/admin/export/users` | Export users CSV | Yes | admin |
| GET | `/api/admin/export/enrollments` | Export enrollments CSV | Yes | admin |
| POST | `/api/admin/import/users` | Import users | Yes | admin |
| POST | `/api/admin/bulk-import-user` | Bulk import CSV | Yes | admin |

### Search & Reports
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/search` | Global search | Yes | — |
| GET | `/api/search/suggestions` | Search suggestions | Yes | — |
| GET | `/api/reports/user-progress/:userId` | User progress report | Yes | admin |
| GET | `/api/reports/analytics` | Analytics report | Yes | admin |

### Assessment & Credentials Admin
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| DELETE | `/api/admin/assessment-attempts/:attemptId` | Delete attempt | Yes | admin |
| GET | `/api/admin/assessment-attempts` | List attempts | Yes | admin |
| POST | `/api/admin/credentials/backfill` | Backfill credentials | Yes | admin |

---

## CMS CONTENT (`server/modules/cms-content.ts`)

### Products
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/stats` | CMS dashboard stats | No | — |
| GET | `/api/cms/products` | List products | Yes | author |
| GET | `/api/cms/products/:id` | Product detail | No | — |
| POST | `/api/cms/products` | Create product | Yes | admin |
| PUT | `/api/cms/products/:id` | Update product | Yes | author |
| DELETE | `/api/cms/products/:id` | Delete product | Yes | admin |
| POST | `/api/cms/products/:id/status` | Change status | Yes | author |
| GET | `/api/cms/products/:productId/workflow-capabilities` | Workflow caps | Yes | — |
| GET | `/api/cms/products/:productId/workflow-transitions` | Transitions | Yes | — |
| POST | `/api/cms/products/:productId/quick-publish` | Quick publish | Yes | author |

### Product ↔ Module Links
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/products/:productId/modules` | List modules | Yes | author |
| POST | `/api/cms/products/:productId/modules` | Add module | Yes | author |
| DELETE | `/api/cms/products/:productId/modules/:moduleId` | Remove module | Yes | author |
| PUT | `/api/cms/products/:productId/modules/reorder` | Reorder | Yes | author |

### Product ↔ Path Links
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/products/:productId/paths` | List paths | Yes | author |
| POST | `/api/cms/products/:productId/paths` | Add path | Yes | author |
| DELETE | `/api/cms/products/:productId/paths/:pathId` | Remove path | Yes | author |
| PUT | `/api/cms/products/:productId/paths/reorder` | Reorder | Yes | author |

### Modules
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/modules` | List modules | No | — |
| GET | `/api/cms/modules/:id` | Module detail | No | — |
| POST | `/api/cms/modules` | Create module | Yes | author |
| PUT | `/api/cms/modules/:id` | Update module | Yes | author |
| DELETE | `/api/cms/modules/:id` | Delete module | Yes | author |
| POST | `/api/cms/modules/:id/status` | Change status | Yes | author |

### Module ↔ Unit Links
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/modules/:moduleId/units` | List units | Yes | author |
| POST | `/api/cms/modules/:moduleId/units` | Add unit | Yes | author |
| DELETE | `/api/cms/modules/:moduleId/units/:unitId` | Remove unit | Yes | author |
| PUT | `/api/cms/modules/:moduleId/units/reorder` | Reorder | Yes | author |

### Learning Units
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/units` | List units | No | — |
| GET | `/api/cms/units/:id` | Unit detail | No | — |
| POST | `/api/cms/units` | Create unit | Yes | author |
| PUT | `/api/cms/units/:id` | Update unit | Yes | author |
| PATCH | `/api/cms/units/:id` | Patch unit | Yes | author |
| DELETE | `/api/cms/units/:id` | Delete unit | Yes | author |
| POST | `/api/cms/units/:id/status` | Change status | Yes | author |
| GET | `/api/cms/units/:unitId/used-in` | Where unit is used | Yes | author |

### Unit ↔ Block Content
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/units/:unitId/blocks` | List blocks | Yes | author |
| POST | `/api/cms/units/:unitId/blocks` | Add block | Yes | author |
| PUT | `/api/cms/blocks/:id` | Update block | Yes | author |
| DELETE | `/api/cms/blocks/:id` | Delete block | Yes | author |

### Unit ↔ Assessment Links
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/units/:unitId/assessments` | List assessments | Yes | author |
| POST | `/api/cms/units/:unitId/assessments` | Link assessment | Yes | author |
| DELETE | `/api/cms/units/:unitId/assessments/:assessmentId` | Unlink | Yes | author |

### Taxonomy Links (Product/Unit)
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/products/:productId/topics` | Product topics | Yes | author |
| POST | `/api/cms/products/:productId/topics` | Add topic | Yes | author |
| DELETE | `/api/cms/products/:productId/topics/:topicId` | Remove topic | Yes | author |
| GET | `/api/cms/products/:productId/personas` | Personas | Yes | author |
| POST | `/api/cms/products/:productId/personas` | Add persona | Yes | author |
| DELETE | `/api/cms/products/:productId/personas/:personaId` | Remove | Yes | author |
| GET | `/api/cms/units/:unitId/skills` | Unit skills | Yes | author |
| POST | `/api/cms/units/:unitId/skills` | Add skill | Yes | author |
| DELETE | `/api/cms/units/:unitId/skills/:skillId` | Remove skill | Yes | author |
| GET | `/api/cms/units/:unitId/topics` | Unit topics | Yes | author |
| POST | `/api/cms/units/:unitId/topics` | Add topic | Yes | author |
| DELETE | `/api/cms/units/:unitId/topics/:topicId` | Remove topic | Yes | author |
| GET | `/api/cms/units/:unitId/prerequisites` | Prerequisites | Yes | author |
| POST | `/api/cms/units/:unitId/prerequisites` | Add prereq | Yes | author |
| DELETE | `/api/cms/units/:unitId/prerequisites/:prerequisiteUnitId` | Remove | Yes | author |

### Duration Computation
| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/units/:unitId/compute-duration` | Calc unit | Yes | author |
| POST | `/api/cms/units/:unitId/apply-duration` | Apply unit | Yes | author |
| GET | `/api/cms/modules/:moduleId/compute-duration` | Calc module | Yes | author |
| POST | `/api/cms/modules/:moduleId/apply-duration` | Apply module | Yes | author |
| GET | `/api/cms/products/:productId/compute-duration` | Calc product | Yes | author |
| POST | `/api/cms/products/:productId/apply-duration` | Apply product | Yes | author |

---

## CMS ASSESSMENTS (`server/modules/cms-assessments.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/assessments` | List assessments | No | — |
| GET | `/api/cms/assessments/:id` | Assessment detail | No | — |
| POST | `/api/cms/assessments` | Create assessment | Yes | author |
| POST | `/api/cms/assessments/import` | Import assessment | Yes | author |
| PUT | `/api/cms/assessments/:id` | Update assessment | Yes | author |
| DELETE | `/api/cms/assessments/:id` | Delete assessment | Yes | admin |
| POST | `/api/cms/assessments/:id/status` | Change status | Yes | author |
| GET | `/api/cms/questions` | List questions | No | — |
| POST | `/api/cms/questions` | Create question | Yes | author |
| GET | `/api/cms/questions/:id` | Question detail | No | — |
| GET | `/api/cms/questions/:id/options` | Question options | No | — |
| POST | `/api/cms/questions/:id/options` | Add option | Yes | author |
| DELETE | `/api/cms/questions/:questionId/options/:optionId` | Delete option | Yes | author |
| GET | `/api/cms/assessments/:assessmentId/questions` | Assessment questions | No | — |
| POST | `/api/cms/assessments/:assessmentId/questions` | Link question | Yes | author |
| DELETE | `/api/cms/assessments/:assessmentId/questions/:questionId` | Unlink | Yes | author |

---

## CMS CREDENTIALS (`server/modules/cms-credentials.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/certifications` | List certifications | No | — |
| POST | `/api/cms/certifications` | Create certification | Yes | author |
| GET | `/api/cms/certifications/:id` | Certification detail | No | — |
| POST | `/api/cms/certifications/:id/status` | Change status | Yes | author |
| PUT | `/api/cms/certifications/:id` | Update certification | Yes | author |
| DELETE | `/api/cms/certifications/:id` | Delete certification | Yes | admin |
| GET | `/api/cms/badges` | List badges | No | — |
| POST | `/api/cms/badges` | Create badge | Yes | author |
| POST | `/api/cms/badges/import` | Import badges | Yes | author |
| GET | `/api/cms/badges/analytics` | Badge analytics | Yes | author |
| GET | `/api/cms/badges/:id` | Badge detail | No | — |
| POST | `/api/cms/badges/:id/status` | Change status | Yes | author |
| PUT | `/api/cms/badges/:id` | Update badge | Yes | author |
| DELETE | `/api/cms/badges/:id` | Delete badge | Yes | admin |
| POST | `/api/cms/badges/ai-generate` | AI generate badges | Yes | author |
| POST | `/api/cms/badges/ai-enhance` | AI enhance badge | Yes | author |
| GET | `/api/cms/certifications/:certId/rules` | Cert rules | Yes | author |
| POST | `/api/cms/certifications/:certId/rules` | Add cert rule | Yes | author |
| DELETE | `/api/cms/certifications/:certId/rules/:ruleId` | Delete rule | Yes | author |
| GET | `/api/cms/badges/:badgeId/rules` | Badge rules | Yes | author |
| POST | `/api/cms/badges/:badgeId/rules` | Add badge rule | Yes | author |
| DELETE | `/api/cms/badges/:badgeId/rules/:ruleId` | Delete rule | Yes | author |
| GET | `/api/certificates/:certificateId/download` | Download cert | Yes | — |
| GET | `/api/certifications/:issuedId/pdf` | Cert PDF | Yes | — |
| POST | `/api/cms/certifications/:id/preview-pdf` | Preview PDF | Yes | author |

---

## CMS MEDIA (`server/modules/cms-media.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/assets` | List assets | No | — |
| GET | `/api/cms/assets/:id` | Asset detail | No | — |
| POST | `/api/cms/assets` | Upload asset | Yes | author |
| PATCH | `/api/cms/assets/:id` | Update asset | Yes | author |
| GET | `/api/cms/assets/:id/usage` | Asset usage | Yes | author |
| DELETE | `/api/cms/assets/:id` | Delete asset | Yes | author |
| GET | `/api/cms/asset-folders` | List folders | No | — |
| POST | `/api/cms/asset-folders` | Create folder | Yes | author |
| PATCH | `/api/cms/asset-folders/:id` | Update folder | Yes | author |
| DELETE | `/api/cms/asset-folders/:id` | Delete folder | Yes | author |
| GET | `/api/cms/asset-folders/all` | All folders (flat) | No | — |

---

## CMS PATHS (`server/modules/cms-paths.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/paths` | List paths | No | — |
| GET | `/api/cms/paths/:id` | Path detail | No | — |
| POST | `/api/cms/paths` | Create path | Yes | author |
| PUT | `/api/cms/paths/:id` | Update path | Yes | author |
| DELETE | `/api/cms/paths/:id` | Delete path | Yes | admin |
| POST | `/api/cms/paths/:id/status` | Change status | Yes | author |
| GET | `/api/cms/paths/:pathId/units` | Path units | No | — |
| POST | `/api/cms/paths/:pathId/units` | Add unit | Yes | author |
| DELETE | `/api/cms/paths/:pathId/units/:unitId` | Remove unit | Yes | author |
| PUT | `/api/cms/paths/:pathId/units/reorder` | Reorder units | Yes | author |
| GET | `/api/cms/paths/:pathId/assessments` | Path assessments | No | — |
| POST | `/api/cms/paths/:pathId/assessments` | Add assessment | Yes | author |
| DELETE | `/api/cms/paths/:pathId/assessments/:assessmentId` | Remove | Yes | author |

---

## CMS TAXONOMY (`server/modules/cms-taxonomy.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/skill-categories` | Skill categories | No | — |
| POST | `/api/cms/skill-categories` | Add category | No | — |
| GET | `/api/cms/skills` | List skills | No | — |
| POST | `/api/cms/skills` | Add skill | No | — |
| GET | `/api/cms/topics` | List topics | No | — |
| POST | `/api/cms/topics` | Add topic | No | — |
| GET | `/api/cms/personas` | List personas | No | — |
| POST | `/api/cms/personas` | Add persona | No | — |
| GET | `/api/cms/product-topic-links` | Product-topic links | No | — |
| GET | `/api/cms/product-skill-links` | Product-skill links | No | — |
| GET | `/api/cms/products/:productId/faqs` | Product FAQs | No | — |
| POST | `/api/cms/products/:productId/faqs` | Add FAQ | Yes | author |
| DELETE | `/api/cms/products/:productId/faqs/:faqId` | Delete FAQ | Yes | author |
| GET | `/api/cms/products/:productId/features` | Product features | No | — |
| POST | `/api/cms/products/:productId/features` | Add feature | Yes | author |
| DELETE | `/api/cms/products/:productId/features/:featureId` | Delete | Yes | author |
| GET | `/api/cms/faqs` | All FAQs | No | — |
| POST | `/api/cms/faqs` | Create FAQ | No | — |
| PUT | `/api/cms/faqs/:id` | Update FAQ | Yes | author |
| DELETE | `/api/cms/faqs/:id` | Delete FAQ | Yes | author |
| GET | `/api/cms/units/:unitId/faqs` | Unit FAQs | No | — |
| POST | `/api/cms/units/:unitId/faqs` | Add unit FAQ | Yes | author |
| DELETE | `/api/cms/units/:unitId/faqs/:faqId` | Delete unit FAQ | Yes | author |
| GET | `/api/cms/glossary` | Glossary | No | — |
| POST | `/api/cms/glossary` | Add term | No | — |
| PUT | `/api/cms/glossary/:id` | Update term | Yes | author |
| DELETE | `/api/cms/glossary/:id` | Delete term | Yes | author |

---

## CMS WORKFLOW (`server/modules/cms-workflow.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/audit-logs` | CMS audit logs | Yes | author |
| GET | `/api/cms/workflow-events` | Workflow events | No | — |
| GET | `/api/cms/roles` | CMS roles | No | — |
| POST | `/api/cms/roles/seed` | Seed roles | Yes | admin |
| GET | `/api/cms/users` | CMS users | No | — |
| GET | `/api/cms/users/:userId/roles` | User CMS roles | No | — |
| POST | `/api/cms/users/:userId/roles` | Assign CMS role | No | — |
| DELETE | `/api/cms/users/:userId/roles/:roleId` | Revoke CMS role | No | — |
| GET | `/api/cms/assignments` | Content assignments | No | — |
| GET | `/api/cms/my-assignments` | My assignments | Yes | — |
| POST | `/api/cms/assignments` | Create assignment | Yes | — |
| PATCH | `/api/cms/assignments/:id` | Update assignment | Yes | — |
| GET | `/api/cms/comments/:entityType/:entityId` | Comments | No | — |
| POST | `/api/cms/comments` | Add comment | Yes | — |
| PATCH | `/api/cms/comments/:commentId/resolve` | Resolve comment | Yes | — |
| GET | `/api/cms/comments/:entityType/:entityId/count` | Comment count | No | — |
| PATCH | `/api/cms/:entityType/:entityId/schedule` | Schedule publish | Yes | — |

---

## CMS AI (`server/modules/cms-ai.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| POST | `/api/cms/ai/generate-path` | AI generate learning path | Yes | author |
| POST | `/api/cms/ai/cluster-paths` | Cluster paths | Yes | author |
| POST | `/api/cms/ai/extend-path` | Extend path | Yes | author |
| POST | `/api/cms/ai/infer-prerequisites` | Infer prerequisites | Yes | author |
| POST | `/api/cms/ai/apply-prerequisites` | Apply prerequisites | Yes | author |
| POST | `/api/cms/ai/generate-path-badge` | Generate path badge | Yes | author |
| POST | `/api/cms/ai/save-path-badge` | Save generated badge | Yes | author |
| POST | `/api/cms/ai/accept-path` | Accept & create path | Yes | author |
| POST | `/api/cms/ai/refine-certificate-template` | Refine cert template | Yes | author |

---

## LEARNER CORE (`server/modules/learner-core.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/learner/dashboard-summary` | Dashboard data | Yes | — |
| GET | `/api/learner/stats` | Learner stats | Yes | — |
| GET | `/api/learner/courses` | Enrolled courses | Yes | — |
| GET | `/api/learner/last-accessed` | Last accessed course | Yes | — |
| GET | `/api/learner/history` | Learning history | Yes | — |
| GET | `/api/courses/:id` | Course detail | Yes | — |
| GET | `/api/catalog` | Course catalog | No | — |
| GET | `/api/catalog/trending` | Trending courses | No | — |
| POST | `/api/enrollments` | Enroll in course | Yes | — |
| GET | `/api/enrollments/:id` | Enrollment detail | Yes | — |

---

## LEARNER PROGRESS (`server/modules/learner-progress.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/learner/units/:unitId/assessments` | Unit assessments | No | — |
| GET | `/api/learner/assessments/:id` | Assessment detail | No | — |
| GET | `/api/learner/assessments/:id/attempts` | Attempt history | Yes | — |
| POST | `/api/learner/assessments/:id/start` | Start assessment | Yes | — |
| GET | `/api/learner/attempts/:attemptId` | Attempt detail | Yes | — |
| POST | `/api/learner/attempts/:attemptId/save` | Save answers | Yes | — |
| POST | `/api/learner/attempts/:attemptId/submit` | Submit attempt | Yes | — |
| GET | `/api/learner/attempts/:attemptId/results` | Results | Yes | — |
| GET | `/api/learner/unit-progress` | All unit progress | Yes | — |
| GET | `/api/learner/unit-progress/:unitId` | Unit progress | Yes | — |
| POST | `/api/learner/unit-progress/:unitId/start` | Start unit | Yes | — |
| POST | `/api/learner/unit-progress/:unitId/complete` | Complete unit | Yes | — |

---

## LEARNER ENGAGEMENT (`server/modules/learner-engagement.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/learner/wishlist` | Wishlist | Yes | — |
| POST | `/api/learner/wishlist` | Add to wishlist | Yes | — |
| DELETE | `/api/learner/wishlist/:wishlistId` | Remove by ID | Yes | — |
| DELETE | `/api/learner/wishlist/item/:itemType/:itemId` | Remove by item | Yes | — |
| GET | `/api/courses/:courseId/reviews` | Course reviews | No | — |
| GET | `/api/courses/:courseId/rating` | Course rating | No | — |
| POST | `/api/courses/:courseId/reviews` | Submit review | Yes | — |
| POST | `/api/reviews/:reviewId/helpful` | Mark helpful | Yes | — |
| GET | `/api/learner/path-subscriptions` | Path subscriptions | Yes | — |
| POST | `/api/learner/path-subscriptions` | Subscribe to path | Yes | — |
| DELETE | `/api/learner/path-subscriptions/:pathId` | Unsubscribe | Yes | — |
| GET | `/api/learner/notes` | Learning notes | Yes | — |
| POST | `/api/learner/notes` | Create note | Yes | — |
| PUT | `/api/learner/notes/:noteId` | Update note | Yes | — |

---

## INSTRUCTOR (`server/modules/instructor.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/instructor/stats` | Dashboard stats | Yes | instructor |
| GET | `/api/instructor/cohorts` | My cohorts | Yes | instructor |
| GET | `/api/instructor/cohorts/:id` | Cohort detail | Yes | instructor |
| GET | `/api/instructor/cohorts/:id/learners` | Cohort learners | Yes | instructor |
| GET | `/api/instructor/learner-progress` | Learner progress | Yes | instructor |
| GET | `/api/instructor/announcements` | Announcements | Yes | instructor |
| POST | `/api/instructor/announcements` | Create announcement | Yes | instructor |
| DELETE | `/api/instructor/announcements/:id` | Delete announcement | Yes | instructor |
| POST | `/api/instructor/cohorts/:id/reminder` | Send reminder | Yes | instructor |

---

## NOTIFICATIONS (`server/modules/notifications.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/users/:id/notification-preferences` | Get prefs | Yes | — |
| PUT | `/api/users/:id/notification-preferences` | Set prefs | Yes | — |
| GET | `/api/notifications` | User notifications | Yes | — |
| GET | `/api/notifications/unread-count` | Unread count | Yes | — |
| PATCH | `/api/notifications/:id/read` | Mark read | Yes | — |
| PATCH | `/api/notifications/mark-all-read` | Mark all read | Yes | — |
| DELETE | `/api/notifications/:id` | Delete notification | Yes | — |
| POST | `/api/admin/notifications/broadcast` | Broadcast | Yes | admin |
| GET | `/api/admin/notification-templates` | Templates | Yes | admin |
| PUT | `/api/admin/notification-templates/:templateId` | Update template | Yes | admin |
| GET | `/api/admin/notification-history` | History | Yes | admin |

---

## FEEDBACK (`server/modules/feedback.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| POST | `/api/feedback/units/:unitId` | Submit unit feedback | Yes | — |
| GET | `/api/feedback/units/:unitId` | Get unit feedback | Yes | — |
| GET | `/api/feedback/units/:unitId/stats` | Unit feedback stats | No | — |
| POST | `/api/feedback/courses/:productId/survey` | Submit course survey | Yes | — |
| GET | `/api/feedback/courses/:productId/survey` | Get course survey | Yes | — |
| GET | `/api/feedback/courses/:productId/stats` | Course survey stats | No | — |
| POST | `/api/feedback/instructors/:instructorId/cohorts/:cohortId` | Instructor feedback | Yes | — |
| GET | `/api/feedback/instructors/:instructorId/stats` | Instructor stats | No | — |
| GET | `/api/feedback/cohorts/:cohortId` | Cohort feedback | No | — |
| POST | `/api/feedback/nps` | Submit NPS | Yes | — |
| GET | `/api/feedback/nps/me` | My latest NPS | Yes | — |
| GET | `/api/feedback/nps/elegibility` | NPS eligibility | Yes | — |
| GET | `/api/admin/feedback/nps-stats` | NPS stats | Yes | admin |
| GET | `/api/admin/feedback/unit-feedback` | All unit feedback | Yes | admin |
| GET | `/api/admin/feedback/course-surveys` | All surveys | Yes | admin |

---

## FORUMS (`server/modules/forums.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/forums` | List forums | No | — |
| GET | `/api/forums/:forumId` | Forum detail | No | — |
| GET | `/api/forums/:forumId/threads` | Forum threads | No | — |
| POST | `/api/forums/:forumId/threads` | Create thread | No | — |
| GET | `/api/threads/:threadId` | Thread detail | No | — |
| GET | `/api/threads/:threadId/replies` | Thread replies | No | — |
| POST | `/api/threads/:threadId/replies` | Add reply | No | — |
| POST | `/api/replies/:replyId/upvote` | Upvote reply | Yes | — |
| PATCH | `/api/replies/:replyId` | Edit reply | Yes | — |
| DELETE | `/api/replies/:replyId` | Delete reply | Yes | — |
| POST | `/api/admin/forums` | Create forum | No | — |

---

## SCORM (`server/modules/scorm.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/scorm-packages` | List packages | Yes | instructor |
| GET | `/api/scorm-packages/:packageId/slides` | Package slides | Yes | instructor |
| POST | `/api/cms/scorm/process/:assetId` | Process SCORM zip | Yes | author |
| GET | `/api/cms/scorm/package/:packageId` | Package detail | No | — |
| GET | `/api/cms/scorm/by-asset/:assetId` | Package by asset | No | — |
| GET | `/api/scorm-content/:packageId/*` | Serve SCORM content | No | — |

---

## SIMULATIONS (`server/modules/simulations.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/simulations` | List simulations | Yes | admin |
| GET | `/api/simulations/published` | Published sims | No | — |
| GET | `/api/simulations/:simulationId` | Sim detail | No | — |
| GET | `/api/simulations/:simulationId/full` | Sim full data | No | — |
| POST | `/api/simulations` | Create simulation | Yes | instructor |
| PUT | `/api/simulations/:simulationId` | Update sim | Yes | instructor |
| DELETE | `/api/simulations/:simulationId` | Delete sim | Yes | instructor |
| GET | `/api/simulations/:simulationId/steps` | Steps | No | — |
| POST | `/api/simulations/:simulationId/steps` | Add step | Yes | instructor |
| PUT | `/api/simulation-steps/:stepId` | Update step | Yes | instructor |
| DELETE | `/api/simulation-steps/:stepId` | Delete step | Yes | instructor |
| POST | `/api/simulations/:simulationId/reorder-steps` | Reorder | Yes | instructor |
| GET | `/api/simulation-steps/:stepId/hotspots` | Hotspots | No | — |
| POST | `/api/simulation-steps/:stepId/hotspots` | Add hotspot | Yes | instructor |
| PUT | `/api/simulation-hotspots/:hotspotId` | Update hotspot | Yes | instructor |
| DELETE | `/api/simulation-hotspots/:hotspotId` | Delete hotspot | Yes | instructor |

---

## QUESTIONNAIRES (`server/modules/questionnaires.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/questionnaires` | List questionnaires | Yes | author |
| GET | `/api/cms/questionnaires/:id` | Questionnaire detail | Yes | author |
| POST | `/api/cms/questionnaires` | Create questionnaire | Yes | author |
| PATCH | `/api/cms/questionnaires/:id` | Update questionnaire | Yes | author |
| DELETE | `/api/cms/questionnaires/:id` | Delete questionnaire | Yes | author |
| PUT | `/api/cms/questionnaires/:id/structure` | Save structure | Yes | author |
| GET | `/api/questionnaire/onboarding` | Onboarding questionnaire | Yes | — |
| GET | `/api/questionnaire/enrollment/:productId` | Enrollment questionnaire | Yes | — |

---

## STUDIO (`server/modules/studio.ts`)

| Method | Path | Purpose | Auth | Role |
|--------|------|---------|:----:|------|
| GET | `/api/cms/studio/projects` | List projects | Yes | author |
| GET | `/api/cms/studio/projects/:projectId/export` | Export project | Yes | author |
| POST | `/api/cms/studio/import/preview` | Import preview | Yes | author |
| POST | `/api/cms/studio/import` | Import project | Yes | author |
