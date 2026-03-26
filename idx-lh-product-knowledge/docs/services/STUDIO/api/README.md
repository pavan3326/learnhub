# STUDIO — API Reference

> **Module:** `server/modules/studio.ts` | **Endpoints:** 6

## Endpoints

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/cms/studio/projects` | List studio projects | Yes |
| GET | `/api/cms/studio/projects/:projectId/export` | Export project | Yes |
| POST | `/api/cms/studio/import/preview` | Import preview — parse, validate, diff | Yes |
| POST | `/api/cms/studio/import` | Confirm import — create content hierarchy | Yes |
| GET | `/api/cms/studio/imports` | Import history | Yes |
| POST | `/api/cms/studio/imports/backfill` | Backfill missing data | Yes |
