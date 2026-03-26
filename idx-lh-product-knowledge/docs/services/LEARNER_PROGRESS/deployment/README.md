# LEARNER_PROGRESS — Deployment

## Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection | Yes |
| `SMTP_HOST` | Email for completion notifications | No |

## Notes
- Credential issuance is synchronous within the submit transaction
- Question pool selection uses cryptographically-fair Fisher-Yates shuffle
