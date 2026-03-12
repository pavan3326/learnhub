# LearnHub — Microservices Assessment & Architecture Strategy

> **Verdict**: Microservices are **NOT recommended** for LearnHub at its current scale.  
> **Recommended approach**: **Modular Monolith** — reorganize the existing codebase into feature modules within a single deployable unit.  
> **Reassess when**: 50K+ concurrent users, 4+ independent dev teams, or non-uniform scaling needs.

---

## Table of Contents

1. [Current Architecture Snapshot](#current-architecture-snapshot)
2. [Microservices Readiness Assessment](#microservices-readiness-assessment)
3. [Cost of Microservices Right Now](#cost-of-microservices-right-now)
4. [Recommended Approach: Modular Monolith](#recommended-approach-modular-monolith)
5. [Current → Modular Monolith Migration Plan](#current--modular-monolith-migration-plan)
6. [What Could Be Extracted Later (If Needed)](#what-could-be-extracted-later-if-needed)
7. [Background Job Queue (Alternative to Microservices)](#background-job-queue-alternative-to-microservices)
8. [When to Reassess Microservices](#when-to-reassess-microservices)
9. [Hypothetical Microservices Architecture (Future Reference)](#hypothetical-microservices-architecture-future-reference)
10. [Decision Matrix](#decision-matrix)

---

## Current Architecture Snapshot

```
┌─────────────────────────────────────────────────┐
│                   CLIENTS                        │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐  │
│  │ Web App  │  │ Mobile   │  │ LMS Studio   │  │
│  │ (React)  │  │ (future) │  │ (Strapi CMS) │  │
│  └────┬─────┘  └────┬─────┘  └──────┬───────┘  │
│       │              │               │           │
└───────┼──────────────┼───────────────┼───────────┘
        │              │               │
        ▼              ▼               ▼
┌─────────────────────────────────────────────────┐
│              SINGLE EXPRESS SERVER                │
│  ┌─────────────────────────────────────────┐     │
│  │           routes.ts (10,300+ lines)     │     │
│  │           100+ API endpoints            │     │
│  │           5 consoles served             │     │
│  └─────────────────────────────────────────┘     │
│  ┌──────┐ ┌────────┐ ┌────────┐ ┌────────┐     │
│  │ Auth │ │ AI Svc │ │ Email  │ │ SCORM  │     │
│  └──────┘ └────────┘ └────────┘ └────────┘     │
│  ┌──────────┐ ┌───────────┐ ┌───────────┐      │
│  │ Workflow │ │ Duration  │ │  Audit    │      │
│  └──────────┘ └───────────┘ └───────────┘      │
├─────────────────────────────────────────────────┤
│              SINGLE POSTGRESQL DB                │
│  Schema: learnhub │ 56+ tables │ Drizzle ORM   │
├─────────────────────────────────────────────────┤
│              SINGLE GCP VM                       │
│  Docker container │ Nginx │ Port 5000           │
│  IP: 35.200.228.50 │ asia-south1-a             │
└─────────────────────────────────────────────────┘
```

### Key metrics

| Metric | Current Value |
|---|---|
| **Server** | 1 Express.js process (Node 20) |
| **Database** | 1 PostgreSQL instance (56+ tables, single schema) |
| **Deployment** | 1 Docker container on 1 GCP VM |
| **Codebase** | ~15,000+ lines of server code |
| **Routes file** | ~10,300 lines, 100+ endpoints |
| **API endpoints** | 100+ across 5 consoles |
| **Target users** | 100-1,000 learners |
| **Dev team** | 1-3 developers |
| **Deploy frequency** | Weekly/monthly |

---

## Microservices Readiness Assessment

### Scoring criteria (industry-standard evaluation)

| Factor | Your Situation | Microservices Threshold | Score |
|---|---|---|---|
| **Team size** | 1-3 developers | 20+ engineers, 4+ teams needing independent deploys | ❌ Not ready |
| **User scale** | ~100-1,000 learners | 100K+ concurrent users with different scaling needs | ❌ Not ready |
| **Deploy frequency** | Weekly/monthly | Multiple teams deploying 10+ times/day independently | ❌ Not ready |
| **Domain complexity** | Single product (LMS) | Multiple distinct products with separate business domains | ❌ Not ready |
| **DB bottleneck** | No — single Postgres handles load fine | One service's load kills another service's queries | ❌ Not ready |
| **Scaling needs** | Uniform (all features scale together) | Non-uniform (video transcoding needs 10x, auth needs 1x) | ❌ Not ready |
| **Org structure** | Single team owns everything | Conway's Law — teams map to services | ❌ Not ready |
| **Failure isolation** | No cascading failures observed | One module crashing takes down unrelated features | ❌ Not ready |
| **Technology diversity** | Uniform (TypeScript everywhere) | Different services need different languages/runtimes | ❌ Not ready |
| **Regulatory/compliance** | Single compliance boundary | Different data residency, PII isolation requirements | ❌ Not ready |

**Result: 0/10 criteria met.** Microservices would be premature optimization.

---

## Cost of Microservices Right Now

### Operational complexity explosion

```
Current (monolith):                    Microservices (hypothetical):
                                       
1 Docker container                     7+ Docker containers
1 deployment pipeline                  7+ CI/CD pipelines
1 log stream to debug                  Distributed tracing (Jaeger/Zipkin)
1 health check                         7+ health checks + circuit breakers
0 service-to-service calls             Dozens of internal API calls
0 network failure modes                Network partitions, timeouts, retries
1 database, direct queries             7 databases + data sync/events
1 schema migration                     Coordinated migrations across services
```

### Specific costs for LearnHub

| Problem | Impact on LearnHub |
|---|---|
| **Data consistency** | Your 56 tables have extensive foreign keys. `cms_products` → `cms_modules` → `cms_learning_units` → `cms_unit_blocks` → `cms_unit_skills`. Splitting this across services means distributed transactions or eventual consistency — massive complexity for zero benefit at your scale. |
| **Shared auth** | Every service needs to validate sessions. Currently one Passport.js middleware handles it. With microservices: JWT tokens, token refresh, auth service as dependency for every other service. |
| **Cross-domain queries** | Admin dashboard queries span users + enrollments + progress + content. One SQL join today becomes 4 service calls + data aggregation tomorrow. |
| **Development speed** | Adding a feature today: edit `routes.ts` + `storage.ts` + one React component. With microservices: edit service A, update its API contract, update service B to consume it, update API gateway routing, test integration. |
| **Debugging** | "Why is this learner's progress not showing?" — today: check one server log. With microservices: trace across auth service → learner service → progress service → content service. Need centralized logging (ELK/Loki) + distributed tracing. |
| **Infrastructure cost** | 7 containers × compute + managed message queue (Redis/RabbitMQ) + API gateway + service mesh ≈ 3-5x current hosting cost. |
| **Team cognitive load** | 1-3 developers managing 7+ services, their interactions, deploy orders, version compatibility. More time on infra than features. |

### The "Amazon does it" fallacy

> "Amazon uses microservices, so we should too."

Amazon has 10,000+ engineers across hundreds of teams. Their organizational structure mandates independent deployment. LearnHub has 1-3 developers. What works for Amazon at 100M users would cripple LearnHub at 1,000 users.

---

## Recommended Approach: Modular Monolith

### What is a modular monolith?

A **modular monolith** organizes code into well-defined feature modules with clear boundaries — but deploys as a **single unit**. You get the organizational benefits of microservices (separation of concerns, clear ownership, testability) without the operational complexity.

### Current structure (messy monolith)

```
server/
  routes.ts              ← 10,300+ lines, ALL endpoints in one file
  storage.ts             ← massive query file, all DB operations
  ai-badge-service.ts
  ai-taxonomy-service.ts
  ai-path-service.ts
  email-service.ts
  scorm-processor.ts
  duration-engine.ts
  audit.ts
  workflow.ts
  db.ts
  index.ts
```

**Problem**: Not microservices vs. monolith — it's that the monolith is disorganized. One 10K-line file is hard to navigate, not a scaling issue.

### Target structure (modular monolith)

```
server/
  index.ts                          ← App init, middleware, mounts all routers
  db.ts                             ← Shared Drizzle connection
  middleware/
    auth.ts                         ← Passport.js, session validation
    rbac.ts                         ← Role-based access control
    error-handler.ts                ← Centralized error handling
    rate-limiter.ts                 ← Rate limiting
  modules/
    auth/
      auth.routes.ts                ← POST /api/login, /api/register, /api/logout
      auth.service.ts               ← Login logic, password hashing, session mgmt
      auth.queries.ts               ← User/session DB queries
    learner/
      learner.routes.ts             ← GET /api/learner/dashboard, /api/learner/catalog, etc.
      learner.service.ts            ← Enrollment, progress tracking, recommendations
      learner.queries.ts            ← Learner-specific DB queries
    cms/
      cms.routes.ts                 ← CRUD for products, modules, units, blocks
      cms.service.ts                ← Content management business logic
      cms.queries.ts                ← CMS content DB queries
    assessment/
      assessment.routes.ts          ← Quiz/exam CRUD, attempt submission, grading
      assessment.service.ts         ← Scoring logic, question randomization
      assessment.queries.ts         ← Assessment DB queries
    credentials/
      credentials.routes.ts         ← Badge/cert CRUD, issuance
      credentials.service.ts        ← Badge earning rules, cert generation
      credentials.queries.ts        ← Badge/cert DB queries
    paths/
      paths.routes.ts               ← Learning path CRUD, progress
      paths.service.ts              ← Path logic, unit sequencing
      paths.queries.ts              ← Path DB queries
    ai/
      ai.routes.ts                  ← AI path builder, taxonomy generation, clustering
      ai-path.service.ts            ← Path generation logic (Gemini)
      ai-taxonomy.service.ts        ← Taxonomy generation logic (Gemini)
      ai-badge.service.ts           ← Badge earning analysis (Gemini)
    admin/
      admin.routes.ts               ← User mgmt, org hierarchy, roles, audit
      admin.service.ts              ← Admin business logic
      admin.queries.ts              ← Admin DB queries
    instructor/
      instructor.routes.ts          ← Cohort management, grading, announcements
      instructor.service.ts         ← Instructor business logic
      instructor.queries.ts         ← Instructor DB queries
    forums/
      forums.routes.ts              ← Threads, replies, moderation
      forums.service.ts             ← Forum business logic
      forums.queries.ts             ← Forum DB queries
    notifications/
      notifications.routes.ts       ← Notification CRUD, push, email
      notifications.service.ts      ← Notification delivery logic
      notifications.queries.ts      ← Notification DB queries
    media/
      media.routes.ts               ← File upload, GCS management
      media.service.ts              ← Storage abstraction (GCS/local)
    workflow/
      workflow.routes.ts            ← Content approval, review
      workflow.service.ts           ← State machine (draft → published)
    scorm/
      scorm.routes.ts               ← SCORM upload, player
      scorm.service.ts              ← ZIP processing, manifest parsing
    studio/
      studio.routes.ts              ← Studio import wizard
      studio.service.ts             ← Studio API integration
  shared/
    types.ts                        ← Shared TypeScript types
    constants.ts                    ← Shared constants
    utils.ts                        ← Shared utilities
```

### How modules are mounted

```typescript
// server/index.ts
import { authRouter } from './modules/auth/auth.routes';
import { learnerRouter } from './modules/learner/learner.routes';
import { cmsRouter } from './modules/cms/cms.routes';
import { assessmentRouter } from './modules/assessment/assessment.routes';
import { credentialsRouter } from './modules/credentials/credentials.routes';
import { pathsRouter } from './modules/paths/paths.routes';
import { aiRouter } from './modules/ai/ai.routes';
import { adminRouter } from './modules/admin/admin.routes';
import { instructorRouter } from './modules/instructor/instructor.routes';
import { forumsRouter } from './modules/forums/forums.routes';
import { notificationsRouter } from './modules/notifications/notifications.routes';
import { mediaRouter } from './modules/media/media.routes';
import { workflowRouter } from './modules/workflow/workflow.routes';
import { scormRouter } from './modules/scorm/scorm.routes';
import { studioRouter } from './modules/studio/studio.routes';

// Mount all module routers
app.use('/api', authRouter);
app.use('/api/learner', learnerRouter);
app.use('/api/cms', cmsRouter);
app.use('/api/assessments', assessmentRouter);
app.use('/api/credentials', credentialsRouter);
app.use('/api/paths', pathsRouter);
app.use('/api/cms/ai', aiRouter);
app.use('/api/admin', adminRouter);
app.use('/api/instructor', instructorRouter);
app.use('/api/forums', forumsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/media', mediaRouter);
app.use('/api/workflow', workflowRouter);
app.use('/api/scorm', scormRouter);
app.use('/api/studio', studioRouter);
```

### Benefits over current structure

| Aspect | Current (1 file) | Modular Monolith |
|---|---|---|
| **Finding code** | Ctrl+F through 10,300 lines | Go to `modules/assessment/` folder |
| **Understanding scope** | Read entire file to understand boundaries | Each module is self-contained |
| **Testing** | Hard to test in isolation | Test each module independently |
| **Code ownership** | "Everything is everyone's" | Clear module ownership |
| **Merge conflicts** | Every PR touches `routes.ts` | PRs scoped to specific modules |
| **Onboarding** | "Read this 10K line file" | "Start with the `learner/` module" |
| **Future extraction** | Hard to identify boundaries | Each module = potential microservice boundary |
| **Deployment** | Same single Docker container | Same single Docker container |
| **Database** | Same single PostgreSQL | Same single PostgreSQL |
| **Performance** | Same | Same (no network overhead) |

---

## Current → Modular Monolith Migration Plan

### Step 1: Create module folders (no logic changes)

Create the folder structure. Don't move any code yet.

### Step 2: Extract routes module by module

Start with the most isolated module and work outward:

| Order | Module | ~Lines to Extract | Dependencies |
|---|---|---|---|
| 1 | `auth` | ~300 | None (foundational) |
| 2 | `media` | ~200 | Auth only |
| 3 | `notifications` | ~200 | Auth only |
| 4 | `forums` | ~300 | Auth only |
| 5 | `admin` | ~1,500 | Auth |
| 6 | `instructor` | ~800 | Auth |
| 7 | `credentials` | ~600 | Auth, AI |
| 8 | `assessment` | ~1,000 | Auth, credentials |
| 9 | `cms` | ~2,000 | Auth, workflow, media |
| 10 | `learner` | ~1,500 | Auth, cms, assessment, credentials |
| 11 | `paths` | ~500 | Auth, cms |
| 12 | `ai` | ~800 | Auth, cms, credentials |
| 13 | `workflow` | ~400 | Auth, cms |
| 14 | `scorm` | ~300 | Auth, media |
| 15 | `studio` | ~500 | Auth, cms |

### Step 3: Extract storage queries into module-specific query files

Break `storage.ts` into per-module query files (`auth.queries.ts`, `learner.queries.ts`, etc.).

### Step 4: Verify

- All existing API endpoints work identically
- No functionality changes
- All tests pass (if any)
- Same single deployment

### Migration rules

- **No feature changes** during migration — pure refactoring
- **One module at a time** — don't try to do everything at once
- **Test after each extraction** — run the app, verify endpoints
- **Keep shared DB connection** — all modules import from `db.ts`
- **No API contract changes** — URLs, request/response shapes stay identical

---

## What Could Be Extracted Later (If Needed)

If LearnHub grows significantly, these two workloads have meaningfully different scaling characteristics from the main API:

### 1. Video/SCORM Processing Worker

| Aspect | Details |
|---|---|
| **Why separate** | CPU-intensive. Extracting SCORM ZIPs, processing video uploads, generating thumbnails — these block the event loop and can starve API request handling. |
| **When to extract** | When video uploads cause noticeable API latency (>500ms p95 on normal endpoints during upload). |
| **How** | Background job queue (BullMQ + Redis), not a separate microservice. Same codebase, separate worker process. |
| **Architecture** | Express server → enqueues job → Redis → Worker process picks up job → processes → writes result to DB |

```
┌──────────┐      ┌───────┐      ┌──────────┐
│ Express  │─────▶│ Redis │─────▶│ Worker   │
│ API      │ add  │ Queue │ pick │ Process  │
│          │ job  │       │  up  │          │
└──────────┘      └───────┘      └──────────┘
     │                                │
     └──────────── PostgreSQL ────────┘
```

### 2. AI/Gemini Processing Worker

| Aspect | Details |
|---|---|
| **Why separate** | External API with unpredictable latency (5-30+ seconds). AI path generation, taxonomy generation, and badge analysis calls can block request slots. |
| **When to extract** | When AI requests queue up and block normal API requests, or when you need to process AI jobs in parallel. |
| **How** | Same BullMQ pattern — enqueue AI job, worker calls Gemini, writes result to DB, notifies client via WebSocket/polling. |
| **Architecture** | Same as above but targeting AI service calls. |

### Important: These are NOT microservices

Both extractions use the **same codebase** and **same database**. They're just **separate Node.js processes** running the worker code:

```bash
# Main API server
node dist/index.cjs

# Video/SCORM worker (same codebase, different entry point)
node dist/workers/media-worker.cjs

# AI worker (same codebase, different entry point)
node dist/workers/ai-worker.cjs
```

Same Docker image, same deployment pipeline, same database. Just 3 processes instead of 1.

---

## Background Job Queue (Alternative to Microservices)

For any async/heavy processing, a job queue is the right solution — not microservices.

### Recommended stack

| Component | Technology | Why |
|---|---|---|
| **Queue** | **BullMQ** | Production-proven, TypeScript, retries, rate limiting, priorities |
| **Broker** | **Redis** | Required by BullMQ, lightweight, you can use a managed instance |
| **Dashboard** | **Bull Board** | Visual monitoring of jobs, built-in with BullMQ |

### Queue categories for LearnHub

```typescript
// server/queues/index.ts
import { Queue } from 'bullmq';

// Video/media processing
export const mediaQueue = new Queue('media', { connection: redis });
// Jobs: scorm-extract, video-thumbnail, file-optimize

// AI processing
export const aiQueue = new Queue('ai', { connection: redis });
// Jobs: generate-path, generate-taxonomy, analyze-badge-earning, cluster-paths

// Email sending
export const emailQueue = new Queue('email', { connection: redis });
// Jobs: send-notification-email, send-cert-email, send-welcome-email

// Certificate PDF generation
export const certQueue = new Queue('certs', { connection: redis });
// Jobs: generate-certificate-pdf, generate-badge-image
```

### When to add this

| Trigger | Add queue for |
|---|---|
| SCORM uploads > 50MB cause API slowness | `mediaQueue` |
| AI generation blocks UI for 10+ seconds | `aiQueue` |
| Email sending causes request delays | `emailQueue` |
| PDF generation is CPU-heavy | `certQueue` |

**Not needed today** — your current scale handles these synchronously without issues.

---

## When to Reassess Microservices

### Traffic-based triggers

| Metric | Current | Reassess At | Action |
|---|---|---|---|
| Concurrent users | <100 | 10,000+ | Consider read replicas, caching |
| Concurrent users | <100 | 50,000+ | Consider service extraction |
| API p95 latency | <200ms | >1,000ms sustained | Profile bottleneck, optimize or extract |
| DB connections | <20 | >80 (approaching pool limit) | Connection pooling (PgBouncer) first |
| CPU usage | <30% | >80% sustained | Vertical scale first, then workers |

### Organizational triggers

| Trigger | Action |
|---|---|
| 4+ developers working on same module | Extract that module's routes to separate file (modular monolith) |
| 2+ teams needing independent deploy cycles | Consider extracting their domain to a separate service |
| Different compliance requirements per feature | Isolate regulated features (e.g., cert issuance in finance) |
| Acquisition of separate product that needs LMS data | API gateway + service extraction for integration |

### Technology triggers

| Trigger | Action |
|---|---|
| Need real-time features (live classes, chat) | Add WebSocket server (same process or separate) |
| Need ML model serving | Separate Python service for inference |
| Need full-text search across content | Add Elasticsearch/Meilisearch as sidecar |
| Need event streaming | Add Redis Streams or Kafka (unlikely at your scale) |

### What to do BEFORE microservices

```
Scale vertically (bigger VM)         ← cheapest, fastest
  ↓ still not enough?
Add read replicas (PostgreSQL)       ← handles read-heavy load
  ↓ still not enough?
Add caching layer (Redis)            ← reduces DB queries
  ↓ still not enough?
Add background workers (BullMQ)      ← offloads heavy processing
  ↓ still not enough?
Add connection pooling (PgBouncer)   ← handles connection limits
  ↓ still not enough?
Horizontal scale (multiple instances)← load balancer + sticky sessions
  ↓ STILL not enough?
Extract specific services             ← NOW microservices make sense
```

---

## Hypothetical Microservices Architecture (Future Reference)

If LearnHub ever reaches 50K+ users with 4+ dev teams, here's what the microservices split would look like. **This is NOT a recommendation for now** — it's a reference for future planning.

```
                    ┌─────────────────┐
                    │   API Gateway   │
                    │  (Kong / Nginx) │
                    └────────┬────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
        ▼                    ▼                    ▼
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│  Auth Service│   │Content Service│   │Learner Svc   │
│  - Login     │   │  - Products  │   │  - Dashboard │
│  - Register  │   │  - Modules   │   │  - Progress  │
│  - Sessions  │   │  - Units     │   │  - Catalog   │
│  - RBAC      │   │  - Blocks    │   │  - Enroll    │
│  PostgreSQL  │   │  PostgreSQL  │   │  PostgreSQL  │
└──────────────┘   └──────────────┘   └──────────────┘
        │                    │                    │
        ▼                    ▼                    ▼
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│Assessment Svc│   │Credential Svc│   │  AI Service  │
│  - Quizzes   │   │  - Badges    │   │  - Path Gen  │
│  - Exams     │   │  - Certs     │   │  - Taxonomy  │
│  - Grading   │   │  - Issuance  │   │  - Clustering│
│  PostgreSQL  │   │  PostgreSQL  │   │  Redis Cache │
└──────────────┘   └──────────────┘   └──────────────┘
        │                    │                    │
        ▼                    ▼                    ▼
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│Notification  │   │ Media Service│   │ Forum Service│
│  Service     │   │  - Upload    │   │  - Threads   │
│  - Push      │   │  - GCS/S3    │   │  - Replies   │
│  - Email     │   │  - SCORM     │   │  - Search    │
│  Redis Queue │   │  Object Store│   │  PostgreSQL  │
└──────────────┘   └──────────────┘   └──────────────┘

Supporting infrastructure required:
  - Service mesh (Istio / Linkerd)
  - Distributed tracing (Jaeger)
  - Centralized logging (ELK / Loki + Grafana)
  - Event bus (Redis Streams / Kafka)
  - Config management (Consul / environment)
  - CI/CD per service (7+ pipelines)
  - Container orchestration (Kubernetes)
  - API gateway with rate limiting
  - Health checks + circuit breakers per service
```

### Why this is overkill for LearnHub today

| Infrastructure need | Monthly cost estimate | Current need |
|---|---|---|
| Kubernetes cluster | $200-500/mo | No — 1 Docker container works |
| 7 managed PostgreSQL instances | $350-700/mo | No — 1 instance ($50/mo) works |
| Redis (managed) | $30-50/mo | Maybe later for caching |
| API Gateway (Kong/managed) | $50-100/mo | No — Nginx handles routing |
| Distributed tracing (Jaeger) | $50-100/mo | No — single server logs are sufficient |
| Centralized logging (ELK) | $100-200/mo | No — Docker logs work |
| **Total additional cost** | **$780-1,650/mo** | **Current: ~$30-50/mo** |

---

## Decision Matrix

### Quick reference for architecture decisions

| Question | Answer | Action |
|---|---|---|
| "Should we use microservices?" | **No** | Stay with monolith, organize into modules |
| "Is our routes.ts too big?" | **Yes** | Refactor into modular monolith (feature folders) |
| "Do we need Kubernetes?" | **No** | Single Docker container on GCP VM is fine |
| "Do we need a message queue?" | **Not yet** | Add BullMQ when AI/video processing causes latency |
| "Do we need Redis?" | **Not yet** | Add when you need caching or job queues |
| "Do we need an API gateway?" | **No** | Nginx reverse proxy is sufficient |
| "Do we need a service mesh?" | **Absolutely not** | Overkill by orders of magnitude |
| "Do we need separate databases?" | **No** | Single PostgreSQL with proper indexes handles your load |
| "Should we add read replicas?" | **Not yet** | When DB queries become the bottleneck at 10K+ users |
| "What about the mobile app backend?" | **Same API** | Mobile app hits the same Express.js endpoints |

### The golden rule

> **Solve the problems you have, not the problems you imagine you might have.**
>
> Your monolith isn't broken. It serves 5 consoles, 100+ endpoints, and 56 tables from a single container — perfectly fine for your scale. The only change worth making today is **organizing the code** (modular monolith), not **splitting the deployment** (microservices).

---

*Last updated: March 2026*
