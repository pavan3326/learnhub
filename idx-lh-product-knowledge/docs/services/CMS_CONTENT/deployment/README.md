# CMS_CONTENT — Deployment

## Runtime

- **Framework:** Express.js (shared monolith)
- **Module registration:** `registerCmsContentRoutes(app)` in `server/index.ts`

## Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |

## Notes

- Largest module by endpoint count (~60 endpoints)
- Duration engine runs server-side calculations based on block types/sizes
- Content versioning creates snapshots on each status transition
