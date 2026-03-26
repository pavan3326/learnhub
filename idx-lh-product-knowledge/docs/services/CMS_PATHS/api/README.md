# CMS_PATHS — API Reference

> **Module:** `server/modules/cms-paths.ts` | **Endpoints:** 13

## Endpoints

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/cms/paths` | List paths | No |
| GET | `/api/cms/paths/:id` | Path detail | No |
| POST | `/api/cms/paths` | Create path | Yes |
| PUT | `/api/cms/paths/:id` | Update path | Yes |
| DELETE | `/api/cms/paths/:id` | Delete path | Yes |
| POST | `/api/cms/paths/:id/status` | Change status | Yes |
| GET | `/api/cms/paths/:pathId/units` | Path units | No |
| POST | `/api/cms/paths/:pathId/units` | Add unit | Yes |
| DELETE | `/api/cms/paths/:pathId/units/:unitId` | Remove unit | Yes |
| PUT | `/api/cms/paths/:pathId/units/reorder` | Reorder units | Yes |
| GET | `/api/cms/paths/:pathId/assessments` | Path assessments | No |
| POST | `/api/cms/paths/:pathId/assessments` | Add assessment | Yes |
| DELETE | `/api/cms/paths/:pathId/assessments/:assessmentId` | Remove | Yes |
