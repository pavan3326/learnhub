# FEEDBACK — API Reference

> **Module:** `server/modules/feedback.ts` | **Endpoints:** 15

## Unit Feedback

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| POST | `/api/feedback/units/:unitId` | Submit unit feedback | Yes |
| GET | `/api/feedback/units/:unitId` | Get unit feedback | Yes |
| GET | `/api/feedback/units/:unitId/stats` | Unit feedback stats | No |

## Course Surveys

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| POST | `/api/feedback/courses/:productId/survey` | Submit course survey | Yes |
| GET | `/api/feedback/courses/:productId/survey` | Get survey responses | Yes |
| GET | `/api/feedback/courses/:productId/stats` | Course survey stats | No |

## Instructor Feedback

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| POST | `/api/feedback/instructors/:instructorId/cohorts/:cohortId` | Submit instructor feedback | Yes |
| GET | `/api/feedback/instructors/:instructorId/stats` | Instructor feedback stats | No |
| GET | `/api/feedback/cohorts/:cohortId` | Cohort feedback | No |

## NPS

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| POST | `/api/feedback/nps` | Submit NPS response | Yes |
| GET | `/api/feedback/nps/me` | My latest NPS | Yes |
| GET | `/api/feedback/nps/elegibility` | NPS eligibility check | Yes |

## Admin Analytics

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/admin/feedback/nps-stats` | NPS stats | Yes |
| GET | `/api/admin/feedback/unit-feedback` | All unit feedback | Yes |
| GET | `/api/admin/feedback/course-surveys` | All surveys | Yes |
