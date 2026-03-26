# AUTH — Deployment

> Deployment configuration for the Auth module.

## Runtime

- **Framework:** Express.js (shared monolith)
- **Module registration:** `registerAuthRoutes(app)` in `server/index.ts`

## Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `SESSION_SECRET` | Express session signing key | Yes |
| `SESSION_MAX_AGE` | Session TTL in milliseconds | No (default: 24h) |

## Middleware

- `express-session` with `connect-pg-simple` store
- `requireAuth` middleware checks `req.session.userId` on protected routes
- `requireSystemRole(role)` middleware checks user's system role
