# CMS_AI — Deployment

## Runtime

- **Framework:** Express.js (shared monolith)
- **Module registration:** `registerCmsAiRoutes(app)` in `server/index.ts`

## Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `OPENAI_API_KEY` | OpenAI API key for GPT-4o-mini | Yes |
| `DATABASE_URL` | PostgreSQL connection string | Yes |

## AI Model Configuration

- **Model:** GPT-4o-mini
- **Temperature:** 0.7 (creative generation)
- **Max tokens:** 4096 per request
- **Retry:** 3 attempts with exponential backoff
