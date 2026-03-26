# LEARNER_CORE — Deployment

## Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection | Yes |

## Notes
- Catalog endpoint is public (no auth required)
- Dashboard aggregates data from multiple tables (enrollments, progress, achievements)
