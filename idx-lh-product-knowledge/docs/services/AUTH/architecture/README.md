# AUTH — Architecture

> Internal design, dependencies, and data flow for the Auth module.

## Module Identity

- **File:** `server/modules/auth.ts`
- **Role:** Authentication & session management

## Auth Flow

```
1. POST /login → validate credentials → create session → set cookie
2. All subsequent requests → session middleware checks req.session.userId
3. Role extracted from users.role (learner | instructor | admin)
4. CMS RBAC: secondary check via cms_user_roles + cms_role_permissions
```

## Dependencies

| Dependency | Purpose |
|-----------|---------|
| `storage.ts` | User CRUD, session management |
| `bcrypt` | Password hashing |
| `express-session` | Session middleware |
| `connect-pg-simple` | PostgreSQL session store |

## Database Tables

| Table | Usage |
|-------|-------|
| `users` | User accounts, credentials, roles |
| `user_sessions` | PostgreSQL-backed session store |
| `platform_settings` | Session config, banner text |

## Configuration

| Setting | Purpose |
|---------|---------|
| Session store | `connect-pg-simple` (PostgreSQL-backed) |
| Session TTL | Configurable via `SESSION_MAX_AGE` |
| Cookie | `httpOnly`, `secure` in production, `sameSite: lax` |
| Password | bcrypt with configurable salt rounds |

## Security

- Passwords never stored in plain text — bcrypt hash only
- Session ID rotated on login to prevent fixation
- Cookie flags prevent XSS/CSRF exposure
- Rate limiting on login endpoint (brute-force protection)
