# SCORM — Deployment

## Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection | Yes |
| `SCORM_EXTRACT_DIR` | Directory for extracted SCORM packages | No (default: `./scorm-content`) |

## Notes
- Extracted SCORM packages served as static files via Express middleware
- SCORM content directory can grow large — plan disk space accordingly
