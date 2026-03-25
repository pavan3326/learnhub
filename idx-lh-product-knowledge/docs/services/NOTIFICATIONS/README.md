# Service: NOTIFICATIONS

## Module
`server/modules/notifications.ts`

## Purpose
Notification system — user notifications, read/unread management, broadcast messaging, notification templates, and delivery history.

## Endpoints (11)

### User Notifications
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/notifications` | Get user's notifications (paginated) |
| GET | `/api/notifications/unread-count` | Unread notification count |
| PATCH | `/api/notifications/:id/read` | Mark notification as read |
| PATCH | `/api/notifications/mark-all-read` | Mark all as read |
| DELETE | `/api/notifications/:id` | Delete notification |

### Preferences
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/users/:id/notification-preferences` | Get user preferences |
| PUT | `/api/users/:id/notification-preferences` | Update user preferences |

### Admin
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/admin/notifications/broadcast` | Broadcast notification to users (by role, org, or all) |
| GET | `/api/admin/notification-templates` | List notification templates |
| PUT | `/api/admin/notification-templates/:templateId` | Update template |
| GET | `/api/admin/notification-history` | Delivery history |

## Auth
User endpoints require authenticated session. Admin endpoints require admin role.

## Dependencies
- Tables: `notifications`, `notification_preferences`, `notification_templates`

## Key Concepts
- Notifications are created by system events (badge earned, assessment graded, enrollment) and admin broadcasts
- Preferences control which notification types a user receives
- Templates define format for system-generated notifications
- Broadcast supports targeting by role, organization, or all users
