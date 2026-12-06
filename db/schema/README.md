# Database schema backup: `learnhub`

Structure only. No rows are exported. Regenerate after every schema change and commit the result:

```bash
node script/dump-schema.cjs learnhub
```

| File | What it holds |
|---|---|
| `learnhub_schema.sql` | Extensions, schema, types, sequences, functions and procedures, tables, constraints, indexes, foreign keys, views, triggers, RLS policies, comments |
| `learnhub_grants.sql` | Privileges and owners on the source server (role names are environment-specific) |

Restore onto an empty PostgreSQL 15 database: `psql -v ON_ERROR_STOP=1 -f learnhub_schema.sql`, then review and run the grants file.

Source: PostgreSQL 15.12 (Ubuntu 15.12-1.pgdg22.04+1).

## Inventory

| Object | Count |
|---|---|
| Tables | 128 |
| Columns | 1264 |
| Primary keys / unique / check / foreign keys | 125 / 46 / 19 / 186 |
| Indexes (total, incl. constraint-backed) | 305 |
| Views | 7 |
| Functions / procedures | 5 / 0 |
| Triggers | 16 |
| Enums / domains / composite types | 10 / 0 / 0 |
| Sequences | 0 |
| RLS policies | 0 |
| Comments | 0 |

## Tables

| Table | Columns |
|---|---|
| achievements | 8 |
| activity_events | 9 |
| activity_feed | 10 |
| announcement_reads | 4 |
| assessment_attempts | 14 |
| audit_log | 10 |
| audit_logs | 13 |
| business_units | 9 |
| certificate_assets | 11 |
| certificates | 12 |
| client_organizations | 14 |
| client_product_licenses | 9 |
| client_users | 8 |
| cms_assessment_questions | 4 |
| cms_assessments | 20 |
| cms_asset_folders | 7 |
| cms_assets | 20 |
| cms_badge_rules | 4 |
| cms_badges | 19 |
| cms_certification_rules | 4 |
| cms_certifications | 14 |
| cms_content_assignments | 13 |
| cms_content_versions | 12 |
| cms_entity_versions | 8 |
| cms_faqs | 8 |
| cms_features | 9 |
| cms_glossary_terms | 10 |
| cms_learning_path_units | 6 |
| cms_learning_paths | 13 |
| cms_learning_units | 17 |
| cms_module_units | 5 |
| cms_modules | 14 |
| cms_path_assessments | 7 |
| cms_path_progress | 10 |
| cms_product_enrollments | 15 |
| cms_product_faqs | 4 |
| cms_product_features | 4 |
| cms_product_modules | 5 |
| cms_product_paths | 5 |
| cms_product_personas | 3 |
| cms_product_topics | 3 |
| cms_products | 21 |
| cms_question_options | 5 |
| cms_questionnaire_options | 6 |
| cms_questionnaire_questions | 9 |
| cms_questionnaire_steps | 7 |
| cms_questionnaires | 13 |
| cms_questions | 10 |
| cms_review_comments | 14 |
| cms_role_permissions | 3 |
| cms_role_personas | 5 |
| cms_roles | 7 |
| cms_skill_categories | 4 |
| cms_skills | 6 |
| cms_studio_imports | 16 |
| cms_tenants | 6 |
| cms_tips | 10 |
| cms_topics | 5 |
| cms_unit_assessments | 4 |
| cms_unit_blocks | 7 |
| cms_unit_faqs | 4 |
| cms_unit_prerequisites | 5 |
| cms_unit_progress | 9 |
| cms_unit_skills | 4 |
| cms_unit_topics | 3 |
| cms_user_roles | 5 |
| cms_workflow_events | 10 |
| cohort_courses | 6 |
| cohort_instructors | 5 |
| cohort_members | 4 |
| cohort_schedules | 15 |
| cohorts | 13 |
| course_completion_surveys | 11 |
| course_prerequisites | 5 |
| course_reviews | 12 |
| courses | 18 |
| diagnostic_results | 13 |
| discussion_forums | 9 |
| discussion_replies | 9 |
| discussion_threads | 13 |
| document_notes | 11 |
| document_view_progress | 11 |
| email_notifications | 20 |
| enrollments | 17 |
| instructor_announcements | 14 |
| instructor_feedback | 10 |
| integration_logs | 10 |
| integration_settings | 15 |
| issued_badges | 10 |
| issued_certifications | 13 |
| learner_notes | 11 |
| learner_profiles | 12 |
| learning_calendar_events | 11 |
| learning_path_subscriptions | 13 |
| lesson_progress | 12 |
| lessons | 15 |
| module_progress | 10 |
| modules | 9 |
| notifications | 10 |
| organizations | 8 |
| platform_nps | 5 |
| platform_settings | 4 |
| product_content_roles | 6 |
| questionnaire_responses | 8 |
| report_definitions | 13 |
| report_runs | 16 |
| scorm_packages | 15 |
| scorm_runtime_data | 15 |
| session | 3 |
| simulation_attempts | 17 |
| simulation_hotspots | 23 |
| simulation_step_results | 13 |
| simulation_steps | 20 |
| simulation_unit_links | 8 |
| simulations | 20 |
| strapi_sync_log | 8 |
| system_settings | 11 |
| tip_interactions | 5 |
| unit_feedback | 7 |
| user_achievements | 5 |
| user_org_assignments | 10 |
| user_points | 13 |
| user_sessions | 7 |
| user_system_roles | 5 |
| user_wishlists | 7 |
| users | 14 |
| video_bookmarks | 7 |
| video_watch_progress | 12 |

## Views

- v_cohort_leaderboard
- v_cohort_progress_summary
- v_course_analytics
- v_courses_frontend
- v_instructor_activity_summary
- v_instructor_course_analytics
- v_user_enrollment_summary

## Functions and procedures

- generate_certificate_number()
- log_enrollment_activity()
- log_lesson_activity()
- update_enrollment_progress()
- update_updated_at_column()

## Triggers

- certificates.generate_certificate_number_trigger
- cohort_schedules.update_cohort_schedules_updated_at
- cohorts.update_cohorts_updated_at
- courses.update_courses_updated_at
- enrollments.trigger_log_enrollment_activity
- enrollments.update_enrollments_updated_at
- instructor_announcements.update_announcements_updated_at
- integration_settings.update_integration_settings_updated_at
- lesson_progress.trigger_log_lesson_activity
- lesson_progress.update_lesson_progress_updated_at
- lessons.update_lessons_updated_at
- module_progress.update_module_progress_updated_at
- modules.update_modules_updated_at
- report_definitions.update_report_definitions_updated_at
- system_settings.update_system_settings_updated_at
- users.update_users_updated_at
