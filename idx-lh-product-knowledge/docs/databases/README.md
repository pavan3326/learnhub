# LearnHub — Database Documentation

## Overview

- **Engine:** PostgreSQL (via Drizzle ORM)
- **Schema:** `learnhub` (single schema, all tables)
- **Total Tables:** ~88
- **ORM Definition:** `shared/schema.ts`
- **Raw SQL:** `database/schema.sql` + `database/schema_additions.sql`
- **Migrations:** `migrations/0000_*.sql` through `migrations/0036_*.sql` (37 files)

## Tables by Domain

### Core LMS (14 tables)
| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `users` | User accounts with role (learner/instructor/admin) | auth, admin |
| `user_sessions` | Session store for auth | auth |
| `platform_settings` | Key-value settings | admin |
| `courses` | Legacy Strapi-linked courses | learner-core |
| `modules` | Legacy Strapi-linked modules | learner-core |
| `lessons` | Legacy Strapi-linked lessons | learner-core |
| `course_prerequisites` | Course prereq rules | learner-core |
| `enrollments` | Legacy course enrollments | admin, learner-core |
| `module_progress` | Legacy module progress | learner-progress |
| `lesson_progress` | Legacy lesson progress | learner-progress |
| `certificates` | Legacy certificates | learner-core |
| `achievements` | Achievement definitions | admin |
| `user_achievements` | Earned achievements | learner-engagement |
| `notifications` | User notifications | notifications |

### CMS Content (18 tables)
| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `cms_tenants` | Multi-tenant root | cms-content |
| `cms_products` | Product academies | cms-content |
| `cms_modules` | Content modules | cms-content |
| `cms_learning_units` | Learning units | cms-content |
| `cms_product_modules` | Product ↔ Module link (ordered) | cms-content |
| `cms_module_units` | Module ↔ Unit link (ordered) | cms-content |
| `cms_unit_blocks` | Rich content blocks within units | cms-content |
| `cms_learning_paths` | Curated learning paths | cms-paths |
| `cms_learning_path_units` | Path ↔ Unit link (ordered) | cms-paths |
| `cms_product_paths` | Product ↔ Path link | cms-paths |
| `cms_assets` | Media library | cms-media |
| `cms_asset_folders` | Asset folder organization | cms-media |
| `cms_content_versions` | Content version snapshots | cms-content |
| `cms_entity_versions` | Entity version history | cms-content |
| `cms_workflow_events` | Status transition log | cms-workflow |
| `cms_features` | Feature definitions | cms-taxonomy |
| `cms_product_features` | Product ↔ Feature link | cms-taxonomy |
| `cms_studio_imports` | External studio imports | studio |

### CMS Assessments (6 tables)
| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `cms_assessments` | Quiz/exam/survey definitions | cms-assessments |
| `cms_questions` | Question bank | cms-assessments |
| `cms_question_options` | Answer options | cms-assessments |
| `cms_assessment_questions` | Assessment ↔ Question link | cms-assessments |
| `cms_unit_assessments` | Unit ↔ Assessment link | cms-assessments |
| `cms_path_assessments` | Path ↔ Assessment link | cms-assessments |

### CMS Taxonomy (12 tables)
| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `cms_skill_categories` | Skill groupings | cms-taxonomy |
| `cms_skills` | Individual skills | cms-taxonomy |
| `cms_topics` | Content topics | cms-taxonomy |
| `cms_role_personas` | Target role definitions | cms-taxonomy |
| `cms_product_personas` | Product ↔ Persona link | cms-taxonomy |
| `cms_product_topics` | Product ↔ Topic link | cms-taxonomy |
| `cms_unit_topics` | Unit ↔ Topic link | cms-taxonomy |
| `cms_unit_skills` | Unit ↔ Skill link | cms-taxonomy |
| `cms_faqs` | FAQ entries | cms-taxonomy |
| `cms_glossary_terms` | Glossary definitions | cms-taxonomy |
| `cms_unit_prerequisites` | Unit prerequisite rules | cms-taxonomy |
| `cms_tips` | Platform tips | cms-taxonomy |

### Credentials (6 tables)
| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `cms_badges` | Badge definitions | cms-credentials |
| `cms_badge_rules` | Badge issuance rules | cms-credentials |
| `cms_certifications` | Certification definitions | cms-credentials |
| `cms_certification_rules` | Cert issuance rules | cms-credentials |
| `issued_badges` | Learner → Badge records | learner-progress |
| `issued_certifications` | Learner → Cert records | learner-progress |

### Org Hierarchy (8 tables)
| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `organizations` | Client organizations | admin |
| `business_units` | Business unit subdivision | admin |
| `user_org_assignments` | User ↔ Org/BU mapping | admin |
| `user_system_roles` | System role assignments | admin |
| `product_content_roles` | CMS role assignments | admin |
| `client_organizations` | Client org definitions | admin |
| `client_product_licenses` | Client product licenses | admin |
| `client_users` | Client user accounts | admin |

### Simulations (6 tables)
| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `simulations` | Simulation definitions | simulations |
| `simulation_steps` | Step screenshots + instructions | simulations |
| `simulation_hotspots` | Interactive click/type areas | simulations |
| `simulation_attempts` | Learner attempts | simulations |
| `simulation_step_results` | Per-step results | simulations |
| `simulation_unit_links` | Simulation ↔ Unit link | simulations |

### Learner Engagement (12 tables)
| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `assessment_attempts` | Quiz attempts + scores | learner-progress |
| `cms_unit_progress` | Unit completion tracking | learner-progress |
| `cms_path_progress` | Path completion tracking | learner-progress |
| `cms_product_enrollments` | Product enrollment records | learner-core |
| `user_wishlists` | Saved/bookmarked content | learner-engagement |
| `course_reviews` | Learner reviews/ratings | learner-engagement |
| `learner_notes` | Per-unit learner notes | learner-engagement |
| `user_points` | XP/gamification points | learner-engagement |
| `video_watch_progress` | Video playback tracking | learner-engagement |
| `document_view_progress` | Document read tracking | learner-engagement |
| `learning_calendar_events` | Calendar deadlines | learner-engagement |
| `learning_path_subscriptions` | Path subscriptions | learner-engagement |

### SCORM (2 tables)
| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `scorm_packages` | SCORM package metadata | scorm |
| `scorm_runtime_data` | Per-learner CMI data | scorm |

### Feedback (4 tables)
| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `unit_feedback` | Unit-level feedback | feedback |
| `course_completion_surveys` | End-of-course surveys | feedback |
| `instructor_feedback` | Instructor ratings | feedback |
| `platform_nps` | Net promoter score | feedback |

### CMS RBAC (5 tables)
| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `cms_roles` | CMS role definitions | admin |
| `cms_role_permissions` | Permission matrix | admin |
| `cms_user_roles` | User ↔ CMS Role | admin |
| `cms_content_assignments` | Content review assignments | cms-workflow |
| `cms_review_comments` | Review comments on content | cms-workflow |

### System (5 tables)
| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `audit_log` | Audit trail | admin |
| `activity_events` | User activity events | admin |
| `email_notifications` | Email send log | notifications |
| `certificate_assets` | Generated PDF files | cms-credentials |
| `strapi_sync_log` | Legacy Strapi sync log | — |

## Multi-Tenancy Design

- All CMS tables have `tenant_id` FK → `cms_tenants.tenant_id`
- Learner tables use org hierarchy: `organizations` → `business_units` → `user_org_assignments`
- Content isolation: products, modules, units, assessments all scoped by tenant
- User isolation: users can belong to multiple orgs/BUs via assignment table

## Migration History

| Migration | Purpose |
|-----------|---------|
| 0000-0004 | Base schema, org hierarchy |
| 0005 | Video player, question difficulty |
| 0006-0007 | Document viewer, SCORM packages |
| 0008 | Session table |
| 0009 | Performance indexes, learner profiles, badge credentials |
| 0010-0011 | Content versioning, feedback system, studio imports |
| 0012-0013 | Questionnaire builder, platform settings |
| 0014-0015 | Simulation voice-over, TTS audio URLs, hotspot precision, certificates |
| 0024-0026 | Tips system, seed BFSI tips, fix issued badges |
| 0035 | Practical tech tips |
| 0036 | Assessment question pool |
