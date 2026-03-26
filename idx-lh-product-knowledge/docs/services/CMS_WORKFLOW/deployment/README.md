# CMS_WORKFLOW — Deployment

## Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection | Yes |

## Notes
- Scheduling system uses date-based checks (no background cron)
- Audit logging is synchronous within the request lifecycle
