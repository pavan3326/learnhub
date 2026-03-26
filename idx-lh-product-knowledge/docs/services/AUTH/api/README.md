# AUTH — API Reference

> **Module:** `server/modules/auth.ts`
> **Total Endpoints:** ~10
> **Auth:** Mixed (public + authenticated)

## Endpoints

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| POST | `/api/auth/login` | Authenticate user (username/email + password) | No |
| GET | `/api/auth/me` | Get current authenticated user | Yes |
| POST | `/api/auth/logout` | End session | Yes |
| GET | `/api/auth/session-info` | Session timeout config | Yes |
| POST | `/api/auth/extend-session` | Refresh session | Yes |
| GET | `/api/auth/access-context` | User role/permissions context | Yes |
| GET | `/api/auth/authorable-products` | Products user can author | Yes |
| POST | `/api/client-errors` | Report client-side error | No |
| GET | `/api/public/stats` | Landing page stats | No |
| GET | `/api/public/banner` | System banner | No |
