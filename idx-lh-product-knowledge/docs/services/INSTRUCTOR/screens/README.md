# INSTRUCTOR — Screen Mappings

| Route | Screen | Key Endpoints |
|-------|--------|--------------|
| `/instructor/dashboard` | Instructor KPIs | `GET /api/instructor/stats` |
| `/instructor/cohorts` | Cohort list | `GET /api/instructor/cohorts` |
| `/instructor/cohorts/:id` | Cohort detail | `GET .../learners`, `GET .../activity` |
| `/instructor/progress` | Learner progress tracking | `GET /api/instructor/learner-progress` |
| `/instructor/insights` | Course analytics | `GET /api/instructor/analytics` |
| `/instructor/grading` | Manual grading | `GET .../assessment-attempts`, `PATCH .../grade` |
| `/instructor/announcements` | Announcements | `GET/POST/DELETE /api/instructor/announcements` |
