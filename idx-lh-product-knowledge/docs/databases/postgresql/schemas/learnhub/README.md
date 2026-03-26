# LearnHub — PostgreSQL Schema Documentation

> Engine: PostgreSQL | ORM: Drizzle | Schema: `learnhub` | ~88 tables

## Directory Index

| File | Domain | Tables |
|------|--------|--------|
| [core-lms.md](core-lms.md) | Users, auth, legacy courses, enrollments, notifications | 14 |
| [cms-content.md](cms-content.md) | Products, modules, units, blocks, paths, versioning | 18 |
| [cms-assessments.md](cms-assessments.md) | Assessments, questions, options, linking | 6 |
| [cms-taxonomy.md](cms-taxonomy.md) | Skills, topics, personas, FAQs, glossary, tips | 12 |
| [credentials.md](credentials.md) | Badges, certifications, issuance | 6 |
| [org-hierarchy.md](org-hierarchy.md) | Orgs, BUs, user assignments, system roles, RBAC | 8 |
| [simulations.md](simulations.md) | SimStudio definitions, steps, hotspots, attempts | 6 |
| [learner-engagement.md](learner-engagement.md) | Progress, attempts, wishlists, reviews, gamification | 12 |
| [scorm.md](scorm.md) | SCORM packages and runtime data | 2 |
| [feedback.md](feedback.md) | Unit feedback, surveys, instructor ratings, NPS | 4 |
| [cms-rbac.md](cms-rbac.md) | CMS roles, permissions, content assignments | 5 |
| [system.md](system.md) | Audit log, activity events, email log, certificates | 5 |

## Cross-Cutting Patterns

- **Multi-tenancy**: All CMS tables carry `tenant_id` FK → `cms_tenants.tenant_id`
- **Soft deletes**: Not used — records deleted via hard delete
- **Timestamps**: All tables have `created_at` (default `now()`); most have `updated_at`
- **UUIDs vs serials**: Primary keys use `serial` (`id`); `tenant_id` uses UUID
- **Ordered links**: Junction tables (`cms_product_modules`, `cms_module_units`, etc.) include `order_index`

## ORM & SQL Sources

| Source | Location |
|--------|----------|
| Drizzle schema | `shared/schema.ts` |
| Raw SQL | `database/schema.sql` + `database/schema_additions.sql` |
| Migrations | `migrations/0000_*.sql` → `migrations/0036_*.sql` (37 files) |
