# LearnHub AIDLC Product Knowledge Base

> **AIDLC** = AI-Driven Integrated Development Lifecycle

Adapted from the WealthForce AIDLC framework (Intellect Design Arena Ltd) for the LearnHub LMS platform.

## Scope & Principles

LearnHub is an enterprise-grade, multi-tenant Learning Management System (LMS) with an integrated CMS, built as a monolithic Node.js/Express + React application backed by PostgreSQL.

### Key Stats

| Metric | Value |
|--------|-------|
| Database Tables | ~88 (Drizzle ORM) |
| API Endpoints | ~280+ REST |
| Client Routes | 82 across 4 consoles |
| Server Modules | 21 route modules + 14 services |
| Migrations | 37 SQL files |
| Tech Stack | TypeScript, React, Express, PostgreSQL, Drizzle ORM |

### Service Domains

| Domain | Module Files | Description |
|--------|-------------|-------------|
| **Auth** | `auth.ts` | Login, session, access-context |
| **Admin** | `admin.ts` | Users, cohorts, orgs, BUs, enrollments, reports, audit |
| **CMS Content** | `cms-content.ts` | Products, modules, units, blocks, workflows |
| **CMS Assessments** | `cms-assessments.ts` | Quizzes, questions, options, linking |
| **CMS Credentials** | `cms-credentials.ts` | Badges, certifications, rules |
| **CMS Media** | `cms-media.ts` | Asset library, folders, upload |
| **CMS Paths** | `cms-paths.ts` | Learning paths, path-unit linking |
| **CMS Taxonomy** | `cms-taxonomy.ts` | Skills, topics, personas, FAQs, glossary |
| **CMS AI** | `cms-ai.ts` | AI-powered path/badge/cert generation |
| **CMS Workflow** | `cms-workflow.ts` | Draft → review → published → archived |
| **Learner Core** | `learner-core.ts` | Dashboard, catalog, enrollments |
| **Learner Progress** | `learner-progress.ts` | Unit/path progress, assessment attempts |
| **Learner Engagement** | `learner-engagement.ts` | Wishlists, reviews, notes, gamification |
| **Instructor** | `instructor.ts` | Cohorts, progress, grading, announcements |
| **Notifications** | `notifications.ts` | Templates, broadcast, preferences |
| **Forums** | `forums.ts` | Discussion threads, replies |
| **Feedback** | `feedback.ts` | Unit feedback, surveys, NPS |
| **SCORM** | `scorm.ts` | Package processing, runtime data |
| **Simulations** | `simulations.ts` | SimStudio, steps, hotspots, TTS |
| **Questionnaires** | `questionnaires.ts` | Onboarding/enrollment questionnaires |
| **Studio** | `studio.ts` | External project import |

## Knowledge Base Structure

```
idx-lh-product-knowledge/
├── docs/
│   ├── README.md                        # This file — scope, principles, service list
│   │
│   ├── architecture/                    # System design & dependencies
│   │   ├── README.md                    # High-level system diagram, dependency matrix
│   │   └── cross-service-integrations.md # 9 integration flows, call chains, shared helpers
│   │
│   ├── infrastructure/                  # CI/CD, environments, deployment
│   │   ├── README.md                    # Environment matrix, deployment overview
│   │   ├── ci-cd-pipeline.md            # Build, deploy, Docker, Nginx, env vars
│   │   └── error-catalog.md             # Error patterns, failure modes, troubleshooting
│   │
│   ├── journeys/                        # End-to-end user flows
│   │   ├── README.md                    # Journey registry & status
│   │   ├── journey-learner-enrollment.md
│   │   ├── journey-content-authoring.md
│   │   ├── journey-assessment-lifecycle.md
│   │   ├── journey-credential-issuance.md
│   │   ├── journey-scorm-playback.md
│   │   ├── journey-simulation-creation.md
│   │   ├── journey-forum-discussion.md
│   │   ├── journey-instructor-review.md
│   │   ├── journey-admin-reporting.md
│   │   └── journey-learning-path.md
│   │
│   ├── services/                        # Per-module documentation
│   │   ├── API_REGISTRY.md              # Complete API endpoint catalog (~290 endpoints)
│   │   ├── AUTH/README.md
│   │   ├── ADMIN/README.md
│   │   ├── CMS_CONTENT/README.md
│   │   ├── CMS_ASSESSMENTS/README.md
│   │   ├── CMS_CREDENTIALS/README.md
│   │   ├── LEARNER_CORE/README.md
│   │   ├── LEARNER_PROGRESS/README.md
│   │   ├── SIMULATIONS/README.md
│   │   └── ... (21 modules total)
│   │
│   ├── databases/                       # Schema & table documentation
│   │   └── README.md                    # All ~88 tables grouped by domain
│   │
│   ├── ui/                              # Screens & routes
│   │   ├── README.md                    # Console overview, navigation structure
│   │   └── routes/                      # Route → screen mapping
│   │       ├── learner.md
│   │       └── admin-cms-instructor.md
│   │
│   └── workflows/                       # AIDLC command checklists
│       └── README.md                    # /lh-design, /lh-develop, /lh-test, /lh-deploy-dev
```

## AIDLC Workflow Commands

| Command | Purpose |
|---------|---------|
| `/lh-design` | Takes `change.md` → produces `design.md` with architecture impact analysis |
| `/lh-plan` | Takes `design.md` → produces `plan.md` with file-level implementation steps |
| `/lh-implement` | Takes `plan.md` → implements changes in code |
| `/lh-test` | Prepares test scripts from `plan.md` |
| `/lh-verify` | Verifies `plan.md` is correctly implemented in code |
| `/lh-review` | Provides review steps for the change |
| `/lh-deploy-dev` | Builds and runs locally (`npm run dev`) |
| `/lh-stats` | Reports token usage, time consumed, files changed |
| `/lh-confidence` | Runs AIDLC confidence score check |
| `/lh-complete-flow` | Full cycle: design → plan → implement → test → verify → review |
