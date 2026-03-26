# NOTIFICATIONS — API Reference

> **Module:** `server/modules/notifications.ts` | **Endpoints:** 11

## User Notifications

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/notifications` | User notifications (paginated) | Yes |
| GET | `/api/notifications/unread-count` | Unread count | Yes |
| PATCH | `/api/notifications/:id/read` | Mark read | Yes |
| PATCH | `/api/notifications/mark-all-read` | Mark all read | Yes |
| DELETE | `/api/notifications/:id` | Delete notification | Yes |

## Preferences

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/users/:id/notification-preferences` | Get prefs | Yes |
| PUT | `/api/users/:id/notification-preferences` | Set prefs | Yes |

## Admin

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| POST | `/api/admin/notifications/broadcast` | Broadcast notification | Yes |
| GET | `/api/admin/notification-templates` | List templates | Yes |
| PUT | `/api/admin/notification-templates/:templateId` | Update template | Yes |
| GET | `/api/admin/notification-history` | Delivery history | Yes |
