# CMS_CREDENTIALS — Deployment

## Runtime

- **Framework:** Express.js (shared monolith)

## Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection | Yes |
| `OPENAI_API_KEY` | AI badge generation | No |

## Notes

- PDF generation uses server-side rendering with template system
- Badge rules evaluated synchronously after assessment submission
- Certificate PDF files stored in `certificate_assets` table
