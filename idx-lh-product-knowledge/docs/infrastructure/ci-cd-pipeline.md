# LearnHub — CI/CD & Deployment Pipeline

> Build, deploy, and operations guide for LearnHub.

---

## Build Pipeline

### NPM Scripts

| Command                 | Purpose                                          |
| ----------------------- | ------------------------------------------------ |
| `npm run dev`           | Start dev server (tsx hot reload)                |
| `npm run build`         | Production build (server bundle + client static) |
| `npm start`             | Start production server                          |
| `npm run check`         | TypeScript type checking                         |
| `npm run db:push`       | Push Drizzle schema to database                  |
| `npm run lint`          | ESLint + jsx-a11y lint check                     |
| `npm run lint:fix`      | Auto-fix lint issues                             |
| `npm run security:scan` | Semgrep SAST scan                                |
| `npm run security:deps` | Snyk dependency vulnerability check              |
| `npm run lighthouse`    | Lighthouse CI performance + a11y audit           |

### Build Process (`script/build.ts`)

```
npm run build
    │
    ├─→ Vite: Build client → dist/public/
    │     ├─→ React app bundle (JS, CSS)
    │     ├─→ index.html
    │     └─→ Static assets (images, fonts)
    │
    └─→ esbuild: Bundle server → dist/index.cjs
          ├─→ All server modules
          ├─→ CommonJS output (single file)
          └─→ Node.js 20 target
```

### Tech Stack Versions

| Component   | Version                |
| ----------- | ---------------------- |
| Node.js     | 20 (Alpine)            |
| TypeScript  | 5.x                    |
| Vite        | 5.x (client build)     |
| esbuild     | via tsx (server build) |
| PostgreSQL  | 15+                    |
| Drizzle ORM | 0.36.x                 |

---

## Deployment Architecture

### Quality Gates (CI Pipeline)

All PR branches run through these gates before merge is allowed:

```
  push / PR
      │
      ▼
  ┌─────────┐
  │ Checkout │
  │ + Install│
  └────┬─────┘
       │
  ┌────┴────┬──────────┬──────────┐
  ▼         ▼          ▼          ▼
tsc check  eslint   semgrep    snyk test
  │         │ jsx-a11y   │         │
  └────┬────┴──────────┴──────────┘
       │
       ▼
  ┌──────────┐
  │ Build    │
  │ (Vite +  │
  │ esbuild) │
  └────┬─────┘
       │
       ▼
  ┌──────────────┐
  │ Lighthouse CI│
  │ Perf ≥ 80   │
  │ A11y ≥ 90   │
  └────┬─────────┘
       │
       ▼
  ✅ merge-ready
```

### GitHub Actions Workflow

File: `.github/workflows/quality-gates.yml`

```yaml
name: Quality Gates
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  lint-and-typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run check # TypeScript
      - run: npm run lint # ESLint + jsx-a11y

  security-sast:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: returntocorp/semgrep-action@v1
        with:
          config: .semgrep.yml

  security-deps:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
        with:
          args: --severity-threshold=high

  build:
    needs: [lint-and-typecheck, security-sast, security-deps]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build

  lighthouse:
    needs: [build]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build
      - run: npm start &
      - uses: treosh/lighthouse-ci-action@v12
        with:
          configPath: lighthouserc.json
```

### Tool Summary

| Layer  | Tool              | Config File         | Catches                        |
| ------ | ----------------- | ------------------- | ------------------------------ |
| Editor | ESLint + jsx-a11y | `eslint.config.js`  | WCAG a11y, hooks, code quality |
| Editor | axe Linter        | VS Code extension   | Runtime a11y (contrast, ARIA)  |
| Editor | Semgrep           | `.semgrep.yml`      | OWASP, injection, code smells  |
| CI     | Semgrep           | `.semgrep.yml`      | SAST security gate             |
| CI     | Snyk              | `.snyk`             | Vulnerable deps, Dockerfile    |
| CI     | Lighthouse        | `lighthouserc.json` | Perf ≥80, A11y ≥90             |
| Manual | Edge DevTools     | —                   | Runtime a11y spot-check        |

> Full toolchain details: [quality-gates.md](quality-gates.md)

---

### Container Deployment (Docker)

```
┌──────────────────────────────────────┐
│          GCP VM (e2-medium)          │
│                                      │
│  ┌──────────┐    ┌────────────────┐  │
│  │  Nginx   │───→│  LearnHub      │  │
│  │  :80     │    │  :5000         │  │
│  │          │    │  (Node.js)     │  │
│  └──────────┘    └────────────────┘  │
│       │                   │          │
│       │          ┌────────────────┐  │
│       └─────────→│  LMS Studio   │  │
│                  │  :3000         │  │
│                  └────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  Volume: /app/storage          │  │
│  │  ├─ uploads/                   │  │
│  │  └─ scorm/                     │  │
│  └────────────────────────────────┘  │
└──────────────┬───────────────────────┘
               │
    ┌──────────┴──────────┐
    │  Cloud SQL / PG     │
    │  (PostgreSQL 15)    │
    └─────────────────────┘
```

### Dockerfile Summary

```dockerfile
FROM node:20-alpine
WORKDIR /app

# Install prod dependencies only
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy pre-built output
COPY dist/ ./dist/

# Storage directories
RUN mkdir -p /app/storage/uploads /app/storage/scorm
VOLUME ["/app/storage"]

EXPOSE 5000
CMD ["node", "dist/index.cjs"]
```

**Key points:**

- Alpine-based for small image size
- `dist/` pre-built by CI — not built inside container
- Persistent volume for uploads and SCORM extraction
- SCORM packages always need local filesystem (even with GCS)

### Nginx Configuration

Two modes supported (see `nginx.conf.example`):

**Mode 1: Subdomain routing**

- `learnhub.yourdomain.com` → port 5000
- `lms-studio.yourdomain.com` → port 3000

**Mode 2: Path-based routing** (single IP)

- `/` → LearnHub (:5000)
- `/studio/` → LMS Studio (:3000)

**Important settings:**

- `client_max_body_size 200M` — SCORM zip uploads
- WebSocket headers for proxy
- X-Forwarded-Proto for HTTPS detection

---

## Database Migration

### Drizzle ORM Workflow

```bash
# Push schema changes to database
npm run db:push    # npx drizzle-kit push

# Manual SQL migration
psql $DATABASE_URL < migrations/0036_assessment_question_pool.sql
```

### Migration Files

Located in `migrations/` directory, numbered sequentially:

- `0001_*.sql` through `0036_*.sql` (37 files)
- Each migration is idempotent where possible
- Applied manually or via `drizzle-kit push`

### Schema Management

- Source of truth: `shared/schema.ts` (Drizzle ORM definitions)
- `drizzle-kit push` diffs schema.ts against live DB and applies changes
- For structural changes, prefer explicit migration SQL files for audit trail

---

## Storage Configuration

### Providers

| Provider  | Config                   | Use Case                 |
| --------- | ------------------------ | ------------------------ |
| **Local** | `STORAGE_PROVIDER=local` | Development, single-node |
| **GCS**   | `STORAGE_PROVIDER=gcs`   | Production, multi-node   |

### SCORM Storage

- SCORM packages always extracted to local filesystem
- Configure: `SCORM_EXTRACT_PATH=/app/storage/scorm`
- Required even when using GCS for other uploads
- Served directly via Express static: `GET /api/scorm-content/:packageId/*`

### Upload Storage

- Local: `LOCAL_STORAGE_PATH=/app/storage`
- GCS: `GCS_PROJECT_ID` + `GCS_BUCKET_NAME`
- Max upload size governed by Nginx (`client_max_body_size`)

---

## Deployment Checklist

### First Deploy

1. Provision PostgreSQL instance
2. Set `DATABASE_URL` environment variable
3. Run `npm run db:push` to create all tables
4. Run `node database/seed.sql` for initial data (platform settings, roles)
5. Build: `npm run build`
6. Docker build & run (or direct `npm start`)
7. Configure Nginx reverse proxy
8. Set `SESSION_SECRET` (random 64-char string)
9. Set `ALLOWED_ORIGINS` for CORS

### Subsequent Deploys

1. Pull latest code
2. `npm ci` (install dependencies)
3. `npm run build` (rebuild client + server)
4. Apply any new migrations in `migrations/` if present
5. Restart server (`pm2 restart` or `docker restart`)

### Post-Deploy Verification

1. GET `/api/public/stats` — should return landing page stats
2. GET `/api/admin/health` — should return system health (requires auth)
3. Login as admin — verify dashboard loads
4. Check Nginx logs for proxy errors

---

## Environment Matrix

| Environment | URL                     | Database  | Purpose             |
| ----------- | ----------------------- | --------- | ------------------- |
| Development | localhost:5000          | Local PG  | Feature development |
| Production  | learnhub.yourdomain.com | Cloud SQL | Live users          |

### Required ENV Variables

| Variable           | Required | Default         |
| ------------------ | :------: | --------------- |
| `DATABASE_URL`     | **Yes**  | —               |
| `SESSION_SECRET`   | **Yes**  | —               |
| `PORT`             |    No    | 5000            |
| `NODE_ENV`         |    No    | development     |
| `ALLOWED_ORIGINS`  |    No    | same-origin     |
| `OPENAI_API_KEY`   |    No    | AI disabled     |
| `SENDGRID_API_KEY` |    No    | Emails disabled |
| `STORAGE_PROVIDER` |    No    | local           |

---

## Monitoring & Health

### Health Endpoint

- `GET /api/admin/health` — System health (admin auth required)
- Returns: DB connectivity, queue status, uptime

### Logging

- All errors logged to `console.error()` (stdout/stderr)
- Structured logs not yet implemented — pipe to CloudWatch/Stackdriver
- Audit trail stored in `audit_logs` table
- Activity events in `activity_events` table

### Key Metrics to Monitor

| Metric                     | Source                                       | Alert Threshold  |
| -------------------------- | -------------------------------------------- | ---------------- |
| DB pool active connections | `pg_stat_activity`                           | > 40 of 50       |
| Email queue backlog        | `email_notifications WHERE status='pending'` | > 100            |
| Failed emails              | `email_notifications WHERE status='failed'`  | > 10/hour        |
| Session count              | `session` table rows                         | > 1000           |
| API response time          | Nginx access log                             | p95 > 2s         |
| Error rate                 | Nginx/server logs                            | > 1% of requests |
