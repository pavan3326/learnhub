# QUESTIONNAIRES — API Reference

> **Module:** `server/modules/questionnaires.ts` | **Endpoints:** 9

## CMS Management

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/cms/questionnaires` | List questionnaires | Yes |
| GET | `/api/cms/questionnaires/:id` | Questionnaire detail | Yes |
| POST | `/api/cms/questionnaires` | Create questionnaire | Yes |
| PATCH | `/api/cms/questionnaires/:id` | Update metadata | Yes |
| DELETE | `/api/cms/questionnaires/:id` | Delete questionnaire | Yes |
| PUT | `/api/cms/questionnaires/:id/structure` | Update full question structure | Yes |

## Learner-Facing

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/questionnaire/onboarding` | Active onboarding questionnaire | Yes |
| GET | `/api/questionnaire/enrollment/:productId` | Enrollment questionnaire | Yes |
| POST | `/api/questionnaire/:id/respond` | Submit response | Yes |
