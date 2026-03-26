# AUTH — Screen Mappings

> Screens that consume Auth module endpoints.

## Route → Screen → API

| Route | Screen | Key Endpoints |
|-------|--------|--------------|
| `/login` | Login page | `POST /api/auth/login` |
| `/` | Landing page | `GET /api/public/stats`, `GET /api/public/banner` |
| (all consoles) | Session check | `GET /api/auth/me`, `GET /api/auth/access-context` |
| (settings) | Password change | `POST /api/users/:id/change-password` |
