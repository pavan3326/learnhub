# LEARNER_PROGRESS — API Reference

> **Module:** `server/modules/learner-progress.ts` | **Endpoints:** 12

## Assessment Attempts

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/learner/units/:unitId/assessments` | Unit assessments | No |
| GET | `/api/learner/assessments/:id` | Assessment detail | No |
| GET | `/api/learner/assessments/:id/attempts` | Attempt history | Yes |
| POST | `/api/learner/assessments/:id/start` | Start assessment | Yes |
| GET | `/api/learner/attempts/:attemptId` | Attempt detail | Yes |
| POST | `/api/learner/attempts/:attemptId/save` | Save answers | Yes |
| POST | `/api/learner/attempts/:attemptId/submit` | Submit attempt | Yes |
| GET | `/api/learner/attempts/:attemptId/results` | Results | Yes |

## Unit Progress

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/learner/unit-progress` | All unit progress | Yes |
| GET | `/api/learner/unit-progress/:unitId` | Unit progress | Yes |
| POST | `/api/learner/unit-progress/:unitId/start` | Start unit | Yes |
| POST | `/api/learner/unit-progress/:unitId/complete` | Complete unit | Yes |
