# CMS_MEDIA — Deployment

## Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection | Yes |
| `UPLOAD_DIR` | File upload directory | No (default: `./uploads`) |

## Notes
- File uploads handled via multer middleware
- Max upload size configurable via Express body parser
