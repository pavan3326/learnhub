# INSTRUCTOR — API Reference

> **Module:** `server/modules/instructor.ts` | **Endpoints:** 15

## Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/instructor/stats` | Dashboard stats |
| GET | `/api/instructor/cohorts` | My cohorts |
| GET | `/api/instructor/cohorts/:id` | Cohort detail |
| GET | `/api/instructor/cohorts/:id/learners` | Cohort learners with progress |
| GET | `/api/instructor/cohorts/:id/activity` | Cohort activity feed |
| GET | `/api/instructor/learner-progress` | Detailed learner progress |
| GET | `/api/instructor/announcements` | List announcements |
| POST | `/api/instructor/announcements` | Create announcement |
| DELETE | `/api/instructor/announcements/:id` | Delete announcement |
| POST | `/api/instructor/cohorts/:id/reminder` | Send cohort reminder |
| POST | `/api/instructor/learners/:userId/reminder` | Send individual reminder |
| GET | `/api/instructor/activity` | Global activity feed |
| GET | `/api/instructor/analytics` | Analytics dashboard |
| GET | `/api/instructor/assessment-attempts` | Attempts needing review |
| PATCH | `/api/instructor/assessment-attempts/:attemptId/grade` | Grade attempt |

All endpoints require `instructor` or `admin` role.
