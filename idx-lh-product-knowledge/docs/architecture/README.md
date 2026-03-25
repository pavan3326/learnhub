# LearnHub — Architecture Overview

## High-Level System Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENTS (Browser)                         │
│  ┌──────────┐  ┌────────────┐  ┌──────────┐  ┌──────────────┐  │
│  │ Learner  │  │ Instructor │  │  Admin   │  │  CMS Author  │  │
│  │ Portal   │  │  Console   │  │ Console  │  │   Console    │  │
│  └────┬─────┘  └─────┬──────┘  └────┬─────┘  └──────┬───────┘  │
│       └──────────────┴──────────────┴───────────────┘           │
│                          React SPA                               │
│              (Vite + TanStack Query + Wouter)                    │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTPS
                    ┌──────┴──────┐
                    │   Nginx     │  (reverse proxy, optional)
                    │  :80/:443   │
                    └──────┬──────┘
                           │
┌──────────────────────────┴──────────────────────────────────────┐
│                    EXPRESS SERVER (:5000)                         │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                   MIDDLEWARE CHAIN                        │    │
│  │  helmet → cors → rate-limit → session → CSP → body-parse│    │
│  └─────────────────────────┬───────────────────────────────┘    │
│                            │                                     │
│  ┌─────────────────────────┴───────────────────────────────┐    │
│  │                   ROUTE MODULES (21)                      │    │
│  │  ┌────────┐ ┌────────────┐ ┌──────────┐ ┌────────────┐  │    │
│  │  │  Auth  │ │   Admin    │ │ Learner  │ │ Instructor │  │    │
│  │  └────────┘ └────────────┘ └──────────┘ └────────────┘  │    │
│  │  ┌────────────────────────────────────────────────────┐  │    │
│  │  │              CMS MODULES                            │  │    │
│  │  │  Content │ Assessments │ Credentials │ Media │ AI  │  │    │
│  │  │  Paths   │ Taxonomy    │ Workflow     │ Studio     │  │    │
│  │  └────────────────────────────────────────────────────┘  │    │
│  │  ┌────────────────────────────────────────────────────┐  │    │
│  │  │           ENGAGEMENT & CONTENT DELIVERY             │  │    │
│  │  │  Forums │ Feedback │ Notifications │ Questionnaires│  │    │
│  │  │  SCORM  │ Simulations │ TTS                        │  │    │
│  │  └────────────────────────────────────────────────────┘  │    │
│  └──────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                   SERVICE LAYER                           │    │
│  │  storage.ts │ ai-client.ts │ email-service.ts            │    │
│  │  tts-service.ts │ scorm-processor.ts │ certificate-pdf.ts│    │
│  │  duration-engine.ts │ workflow.ts │ audit.ts              │    │
│  └─────────────────────────┬───────────────────────────────┘    │
│                            │                                     │
└────────────────────────────┼────────────────────────────────────┘
                             │
         ┌───────────────────┼───────────────────┐
         │                   │                   │
    ┌────┴────┐    ┌────────┴────────┐   ┌──────┴──────┐
    │PostgreSQL│    │   File Storage   │   │  OpenAI API  │
    │ learnhub │    │  ./storage/      │   │  (GPT-4o)    │
    │  schema  │    │  scorm/ tts/     │   │  TTS-1       │
    │ 88 tables│    │  uploads/        │   │              │
    └──────────┘    └─────────────────┘   └──────────────┘
```

## Service Dependency Matrix

| Module | Depends On (Server) | Database Tables | External |
|--------|-------------------|-----------------|----------|
| **auth** | storage, session | users, user_sessions, platform_settings | — |
| **admin** | storage, audit, email | users, cohorts, enrollments, orgs, BUs, audit_log | — |
| **cms-content** | storage, workflow, duration-engine | cms_products, cms_modules, cms_learning_units, cms_unit_blocks, cms_product_modules, cms_module_units | — |
| **cms-assessments** | storage | cms_assessments, cms_questions, cms_question_options, cms_assessment_questions | — |
| **cms-credentials** | storage, certificate-pdf, ai-badge | cms_badges, cms_certifications, cms_badge_rules, cms_certification_rules, issued_badges, issued_certifications | OpenAI |
| **cms-media** | storage | cms_assets, cms_asset_folders | — |
| **cms-paths** | storage | cms_learning_paths, cms_learning_path_units, cms_product_paths | — |
| **cms-taxonomy** | storage | cms_skills, cms_topics, cms_role_personas, cms_faqs, cms_glossary_terms, cms_features | — |
| **cms-ai** | ai-client, storage | (reads CMS tables; writes paths, badges, certs) | OpenAI |
| **cms-workflow** | storage, workflow | cms_workflow_events | — |
| **learner-core** | storage | enrollments, cms_product_enrollments, courses | — |
| **learner-progress** | storage, email | cms_unit_progress, cms_path_progress, assessment_attempts, issued_badges, issued_certifications | — |
| **learner-engagement** | storage | user_wishlists, course_reviews, learner_notes, user_points, video_watch_progress | — |
| **instructor** | storage | cohorts, cohort_members, enrollments, instructor_announcements | — |
| **notifications** | storage, email | notifications, email_notifications | SMTP |
| **forums** | storage | (discussion tables) | — |
| **feedback** | storage | unit_feedback, course_completion_surveys, platform_nps | — |
| **scorm** | scorm-processor, storage | scorm_packages, scorm_runtime_data | — |
| **simulations** | ai-simulation, tts, storage | simulations, simulation_steps, simulation_hotspots, simulation_attempts | OpenAI, TTS |
| **questionnaires** | storage | cms_questionnaires, questionnaire_responses | — |
| **studio** | storage | cms_studio_imports | — |

## Data Flow: Learner Accessing Content

```
Browser                    Express Server                    PostgreSQL
  │                              │                               │
  │  GET /api/learner/           │                               │
  │  product/:id ────────────►   │                               │
  │                              │  Auth middleware               │
  │                              │  (session check) ─────────►   │
  │                              │                   ◄─────────  │
  │                              │                               │
  │                              │  learner-core.ts              │
  │                              │  storage.getCMSProduct() ──►  │
  │                              │                   ◄─────────  │
  │                              │  storage.getModules() ─────►  │
  │                              │                   ◄─────────  │
  │  ◄───────────── JSON ────── │                               │
  │                              │                               │
  │  GET /api/scorm-content/     │                               │
  │  :pkgId/player.html ─────►  │                               │
  │                              │  Static file serve            │
  │                              │  (path traversal guard)       │
  │  ◄──── HTML + JS + Assets   │  from ./storage/scorm/:pkgId  │
  │                              │                               │
  │  POST /api/learner/scorm/    │                               │
  │  :unitId/commit ──────────►  │                               │
  │                              │  scorm.ts                     │
  │                              │  upsert runtime data ──────►  │
  │                              │                   ◄─────────  │
  │  ◄───────────── 200 OK      │                               │
```

## Security Architecture

| Layer | Mechanism |
|-------|-----------|
| **Transport** | HTTPS via Nginx (TLS termination) |
| **Headers** | Helmet (X-Frame-Options, X-Content-Type-Options, Referrer-Policy, CSP) |
| **Rate Limiting** | express-rate-limit (configurable per route) |
| **Session** | express-session with connect-pg-simple (PostgreSQL-backed) |
| **Authentication** | Session-based (bcrypt password hashing) |
| **Authorization** | Role-based: `learner`, `instructor`, `admin` + CMS RBAC |
| **Multi-tenancy** | `tenant_id` FK on all CMS tables; org hierarchy for learner isolation |
| **SCORM Security** | Path traversal protection on file serving; iframe CSP relaxation for SCORM |
| **Input Validation** | Zod schemas on shared types; server-side validation on all mutations |
| **Audit** | `audit_log` + `activity_events` tables tracking all sensitive operations |
