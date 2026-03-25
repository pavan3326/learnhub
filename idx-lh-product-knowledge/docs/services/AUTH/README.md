# Service: AUTH

**File:** `server/modules/auth.ts`
**Identity:** Authentication & session management

## Controllers / Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/auth/login` | Authenticate user (username/email + password) |
| POST | `/api/auth/logout` | Destroy session |
| GET | `/api/auth/me` | Get current authenticated user |
| POST | `/api/auth/register` | Register new user (admin-created or self-reg) |
| PUT | `/api/auth/password` | Change password |
| GET | `/api/auth/access-context` | Get role, org, tenant context for current user |
| GET | `/api/auth/public-stats` | Public platform stats (course count, learner count) |

## Dependencies

- **storage.ts** — user CRUD, session management
- **Tables:** `users`, `user_sessions`, `platform_settings`
- **Middleware:** bcrypt for password hashing, express-session

## Auth Flow

1. `POST /login` → validate credentials → create session → set cookie
2. All subsequent requests → session middleware checks `req.session.userId`
3. Role extracted from `users.role` (`learner` | `instructor` | `admin`)
4. CMS RBAC: secondary check via `cms_user_roles` + `cms_role_permissions`

## Configuration

- Session store: `connect-pg-simple` (PostgreSQL-backed)
- Session TTL: configurable via `SESSION_MAX_AGE`
- Cookie: `httpOnly`, `secure` in production, `sameSite: lax`
