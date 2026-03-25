# Service: LEARNER_CORE

**File:** `server/modules/learner-core.ts`
**Identity:** Learner dashboard, catalog, enrollments, product access

## Controllers / Endpoints (~20)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/learner/dashboard` | Dashboard KPIs (in-progress, completed, streak) |
| GET | `/api/learner/my-learning` | Enrolled courses/products |
| GET | `/api/learner/catalog` | Browse available products |
| GET | `/api/learner/products/:id` | Get product with modules/units for learner |
| POST | `/api/learner/enroll/:productId` | Self-enroll in product |
| GET | `/api/learner/enrollments` | Get enrollment list |
| GET | `/api/learner/history` | Completed courses |
| GET | `/api/learner/achievements` | Earned badges & certs |
| GET | `/api/learner/certificates` | Issued certificates |
| GET | `/api/learner/certificates/:id/pdf` | Download certificate PDF |
| GET | `/api/learner/points` | XP/gamification points |

## Dependencies

- **storage.ts** — enrollment queries, product access checks
- **Tables:** `cms_product_enrollments`, `enrollments`, `cms_products`, `cms_modules`, `cms_learning_units`, `issued_badges`, `issued_certifications`, `user_points`

## Product Access Control

1. Learner must be enrolled (via `cms_product_enrollments` or `enrollments`)
2. Only `published` products/modules/units are visible
3. Module unlock rules: `none`, `after_prev_complete`, `date_based`, `prereq_based`
4. Unit completion rules: `view_only`, `mark_complete`, `assessment_required`, `pass_required`
