# LEARNER_CORE — API Reference

> **Module:** `server/modules/learner-core.ts` | **Endpoints:** ~10

## Endpoints

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/learner/dashboard-summary` | Dashboard data | Yes |
| GET | `/api/learner/stats` | Learner stats | Yes |
| GET | `/api/learner/courses` | Enrolled courses | Yes |
| GET | `/api/learner/last-accessed` | Last accessed course | Yes |
| GET | `/api/learner/history` | Learning history | Yes |
| GET | `/api/courses/:id` | Course detail | Yes |
| GET | `/api/catalog` | Course catalog | No |
| GET | `/api/catalog/trending` | Trending courses | No |
| POST | `/api/enrollments` | Enroll in course | Yes |
| GET | `/api/enrollments/:id` | Enrollment detail | Yes |
