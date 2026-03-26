# CMS_ASSESSMENTS — Deployment

## Runtime

- **Framework:** Express.js (shared monolith)
- **Module registration:** `registerCmsAssessmentRoutes(app)` in `server/index.ts`

## Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |

## Notes

- No external dependencies — pure CRUD with database
- Assessment question pool uses Fisher-Yates shuffle for randomization
