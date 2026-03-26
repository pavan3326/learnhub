# INSTRUCTOR — Deployment

## Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection | Yes |

## Notes
- Reminders create notification records via the notification system
- Grading updates are atomic — score + status + notification in single transaction
