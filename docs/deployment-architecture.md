# LearnHub — Deployment Architecture

## Live Environment Overview

LearnHub runs on a single **Google Cloud Platform (GCP) Compute Engine** VM with two containerized applications fronted by **Caddy** for automatic HTTPS/SSL via Let's Encrypt.

---

## Architecture Diagram

```
                         ┌──────────────────────────────────────────┐
                         │            Internet / Users              │
                         └──────────────┬───────────────────────────┘
                                        │
                                        ▼
                    ┌───────────────────────────────────────────┐
                    │        GCP Compute Engine (VM)            │
                    │        Instance: lms-video-studio         │
                    │        Zone: asia-south1-a                │
                    │        IP: 35.200.228.50                  │
                    │                                           │
                    │   ┌───────────────────────────────────┐   │
                    │   │         Caddy (Reverse Proxy)     │   │
                    │   │     Ports 80 (→301) & 443 (SSL)   │   │
                    │   │     Auto SSL via Let's Encrypt     │   │
                    │   │                                   │   │
                    │   │  ┌─────────────────────────────┐  │   │
                    │   │  │ learnhub.35.200.228.50      │  │   │
                    │   │  │         .sslip.io            │  │   │
                    │   │  │    → localhost:5000          │  │   │
                    │   │  └─────────────────────────────┘  │   │
                    │   │  ┌─────────────────────────────┐  │   │
                    │   │  │ 35.200.228.50.sslip.io      │  │   │
                    │   │  │    → localhost:3000          │  │   │
                    │   │  └─────────────────────────────┘  │   │
                    │   └───────────────────────────────────┘   │
                    │                                           │
                    │   ┌──────────────────┐ ┌──────────────┐   │
                    │   │  Docker:         │ │  Docker:      │   │
                    │   │  learnhub        │ │  lms-studio   │   │
                    │   │  Port 5000       │ │  Port 3000    │   │
                    │   │  Node.js 20      │ │  Node.js 20   │   │
                    │   │  4GB RAM / 1.5CPU│ │               │   │
                    │   └────────┬─────────┘ └──────────────┘   │
                    │            │                               │
                    │            │ --add-host=                   │
                    │            │ host.docker.internal           │
                    │            │ :host-gateway                 │
                    │            │                               │
                    │   ┌────────▼──────────────────────────┐   │
                    │   │       Persistent Storage           │   │
                    │   │  ~/learnhub-storage (bind mount)   │   │
                    │   │  ~/learnhub/gcs-key.json           │   │
                    │   └───────────────────────────────────┘   │
                    └───────────────────┬───────────────────────┘
                                        │
                         ┌──────────────▼───────────────────────┐
                         │     GCP Cloud SQL / PostgreSQL        │
                         │     Host: 34.46.225.176:5432          │
                         │     DB: click_analytics               │
                         │     Schema: learnhub                  │
                         │     50+ tables, JSONB, Drizzle ORM    │
                         └──────────────────────────────────────┘
                                        │
                         ┌──────────────▼───────────────────────┐
                         │     Google Cloud Storage (GCS)        │
                         │     Media, SCORM packages, uploads    │
                         │     Service Account Key auth          │
                         └──────────────────────────────────────┘
```

---

## Component Details

### 1. Caddy — Reverse Proxy & SSL Termination

| Setting | Value |
|---------|-------|
| Config File | `/etc/caddy/Caddyfile` |
| Ports | 80 (HTTP → HTTPS redirect), 443 (HTTPS) |
| SSL | Automatic via Let's Encrypt (ACME HTTP-01 challenge) |
| LearnHub Domain | `https://learnhub.35.200.228.50.sslip.io` |
| Studio Domain | `https://35.200.228.50.sslip.io` |

**Caddyfile:**
```
35.200.228.50.sslip.io {
    reverse_proxy localhost:3000
}

learnhub.35.200.228.50.sslip.io {
    reverse_proxy localhost:5000
}
```

### 2. LearnHub — LMS/CMS Application

| Setting | Value |
|---------|-------|
| Container Name | `learnhub` |
| Image | Built on-VM via Dockerfile |
| Port | 5000 (mapped to host) |
| Runtime | Node.js 20 |
| Memory Limit | 4 GB |
| CPU Limit | 1.5 cores |
| Restart Policy | `unless-stopped` |
| Health Check | `GET /health` (6 retries, 5s interval) |
| Session Store | PostgreSQL (`session` table) |
| Cookie | `learnhub.sid`, secure, httpOnly, sameSite=lax |

**Environment Variables (via GitHub Secrets):**
- `NODE_ENV=production`
- `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`
- `DATABASE_SCHEMA=learnhub`
- `STORAGE_PROVIDER=gcs`
- `GCS_PROJECT_ID`, `GCS_BUCKET_NAME`, `GCS_KEY_FILE`
- `STUDIO_API_URL`, `STUDIO_API_KEY`

### 3. LMS Video Studio — Content Studio

| Setting | Value |
|---------|-------|
| Container Name | `lms-studio` |
| Port | 3000 (mapped to host) |
| Domain | `https://35.200.228.50.sslip.io` |

### 4. PostgreSQL Database

| Setting | Value |
|---------|-------|
| Host | 34.46.225.176 |
| Port | 5432 |
| Database | `click_analytics` |
| Schema | `learnhub` |
| Tables | 50+ (Drizzle ORM managed) |
| Migrations | `migrations/` directory, applied via Drizzle |
| Connection Pool | 50 connections |

### 5. Google Cloud Storage

| Setting | Value |
|---------|-------|
| Purpose | Media files, SCORM packages, user uploads |
| Auth | Service account key (`gcs-key.json`) |
| Mount | `/app/gcs-key.json` (read-only bind mount) |

---

## CI/CD Pipeline

```
  Developer pushes to main
          │
          ▼
  GitHub Actions Workflow (.github/workflows/deploy.yml)
          │
          ├── Checkout code
          ├── Authenticate with GCP (Service Account)
          ├── Setup Node.js 20
          ├── npm ci && npm run build
          ├── Create deploy.tar.gz (Dockerfile + dist/)
          ├── SCP archive + GCS key to VM
          │
          ▼
  On VM (via gcloud compute ssh):
          ├── Extract archive to ~/learnhub
          ├── docker build -t learnhub .
          ├── docker rm -f learnhub
          ├── docker run (with all env vars from secrets)
          └── Health check (6 retries × 5s)
```

**Pipeline triggers:** Push to `main` branch, or manual `workflow_dispatch`.

---

## Networking

| Connection | From → To | Method |
|------------|-----------|--------|
| User → LearnHub | Internet → Caddy:443 → localhost:5000 | HTTPS (TLS 1.2/1.3) |
| User → Studio | Internet → Caddy:443 → localhost:3000 | HTTPS (TLS 1.2/1.3) |
| LearnHub → Studio API | Docker container → host.docker.internal:3000 | HTTP (internal) |
| LearnHub → PostgreSQL | Docker container → 34.46.225.176:5432 | TCP (pg wire protocol) |
| LearnHub → GCS | Docker container → GCS API | HTTPS |

**Docker Networking:** Bridge mode with `--add-host=host.docker.internal:host-gateway` to allow container-to-host communication.

---

## Security

- **SSL/TLS**: Automatic via Caddy + Let's Encrypt (auto-renewal)
- **Session Cookies**: `secure: true` (HTTPS only), `httpOnly: true`, `sameSite: lax`
- **Security Headers**: Helmet.js (CSP, HSTS, X-Frame-Options, X-Content-Type-Options)
- **RBAC**: 5 system roles, 30+ entitlements, granular access control
- **Audit Trail**: Every mutation logged with actor, entity, IP, timestamp
- **Trust Proxy**: Enabled for `X-Forwarded-*` headers from Caddy

---

## Access URLs

| Application | URL |
|-------------|-----|
| LearnHub (LMS/CMS) | `https://learnhub.35.200.228.50.sslip.io` |
| LMS Video Studio | `https://35.200.228.50.sslip.io` |

---

## Infrastructure Specs

| Resource | Detail |
|----------|--------|
| Cloud Provider | Google Cloud Platform |
| VM Instance | `lms-video-studio` |
| Zone | `asia-south1-a` (Mumbai) |
| Public IP | `35.200.228.50` |
| OS | Ubuntu (Debian-based) |
| Container Runtime | Docker |
| Reverse Proxy | Caddy v2 |
| DNS | sslip.io (wildcard DNS for IP-based domains) |
