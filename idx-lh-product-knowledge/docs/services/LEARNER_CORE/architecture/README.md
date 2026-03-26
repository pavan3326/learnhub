# LEARNER_CORE — Architecture

## Module Identity
- **File:** `server/modules/learner-core.ts`
- **Role:** Learner dashboard, catalog, enrollments, product access

## Database Tables
`cms_product_enrollments`, `enrollments`, `cms_products`, `cms_modules`, `cms_learning_units`, `issued_badges`, `issued_certifications`, `user_points`

## Product Access Control

1. Learner must be enrolled (via `cms_product_enrollments` or `enrollments`)
2. Only `published` products/modules/units are visible
3. Module unlock rules: `none`, `after_prev_complete`, `date_based`, `prereq_based`
4. Unit completion rules: `view_only`, `mark_complete`, `assessment_required`, `pass_required`
