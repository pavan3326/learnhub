# CMS_ASSESSMENTS — API Reference

> **Module:** `server/modules/cms-assessments.ts`
> **Total Endpoints:** 16
> **Auth:** Mixed (public read + author write)

## Endpoints

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/cms/assessments` | List assessments | No |
| GET | `/api/cms/assessments/:id` | Assessment detail | No |
| POST | `/api/cms/assessments` | Create assessment | Yes |
| POST | `/api/cms/assessments/import` | Import assessment | Yes |
| PUT | `/api/cms/assessments/:id` | Update assessment | Yes |
| DELETE | `/api/cms/assessments/:id` | Delete assessment | Yes |
| POST | `/api/cms/assessments/:id/status` | Change status | Yes |
| GET | `/api/cms/questions` | List questions | No |
| POST | `/api/cms/questions` | Create question | Yes |
| GET | `/api/cms/questions/:id` | Question detail | No |
| GET | `/api/cms/questions/:id/options` | Question options | No |
| POST | `/api/cms/questions/:id/options` | Add option | Yes |
| DELETE | `/api/cms/questions/:questionId/options/:optionId` | Delete option | Yes |
| GET | `/api/cms/assessments/:assessmentId/questions` | Assessment questions | No |
| POST | `/api/cms/assessments/:assessmentId/questions` | Link question | Yes |
| DELETE | `/api/cms/assessments/:assessmentId/questions/:questionId` | Unlink | Yes |
