# ADMIN — Deployment

> Deployment configuration for the Admin module.

## Runtime

- **Framework:** Express.js (shared monolith)
- **Module registration:** `registerAdminRoutes(app)` in `server/index.ts`
- **Port:** Shared with main application (default `5000`)

## Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `SESSION_SECRET` | Express session secret | Yes |
| `SMTP_HOST` | Email server for notifications | No |

## Middleware Stack

```
requireAuth → requireSystemRole("admin") → route handler → audit.log()
```

## Health Check

- `GET /api/admin/health` — returns system status, DB connectivity, uptime
