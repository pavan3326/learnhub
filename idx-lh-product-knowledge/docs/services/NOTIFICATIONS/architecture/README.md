# NOTIFICATIONS — Architecture

## Module Identity
- **File:** `server/modules/notifications.ts`
- **Role:** Notification system — user notifications, read/unread, broadcast, templates

## Database Tables
`notifications`, `notification_preferences`, `notification_templates`

## Key Concepts
- Notifications created by system events (badge earned, assessment graded, enrollment) and admin broadcasts
- Preferences control which notification types a user receives
- Templates define format for system-generated notifications
- Broadcast supports targeting by role, organization, or all users
