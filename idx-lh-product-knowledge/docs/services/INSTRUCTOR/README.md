# Service: INSTRUCTOR

## Module
`server/modules/instructor.ts`

## Purpose
Instructor console backend — cohort management, learner progress monitoring, announcements, reminders, analytics, activity feeds, and assessment grading.

## Endpoints (15)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/instructor/stats` | Dashboard stats (learners, cohorts, completions) |
| GET | `/api/instructor/cohorts` | List instructor's cohorts |
| GET | `/api/instructor/cohorts/:id` | Cohort detail |
| GET | `/api/instructor/cohorts/:id/learners` | Learners in cohort with progress |
| GET | `/api/instructor/cohorts/:id/activity` | Recent activity feed for cohort |
| GET | `/api/instructor/learner-progress` | Detailed learner progress (filterable) |
| GET | `/api/instructor/announcements` | List announcements |
| POST | `/api/instructor/announcements` | Create announcement (to cohort) |
| DELETE | `/api/instructor/announcements/:id` | Delete announcement |
| POST | `/api/instructor/cohorts/:id/reminder` | Send reminder to cohort |
| POST | `/api/instructor/learners/:userId/reminder` | Send reminder to individual learner |
| GET | `/api/instructor/activity` | Global activity feed |
| GET | `/api/instructor/analytics` | Analytics dashboard (completion rates, time metrics) |
| GET | `/api/instructor/assessment-attempts` | List assessment attempts needing review |
| PATCH | `/api/instructor/assessment-attempts/:attemptId/grade` | Grade an assessment attempt |

## Auth
Requires `instructor` or `admin` role.

## Dependencies
- Tables: `cohorts`, `cohort_members`, `cms_unit_progress`, `assessment_attempts`, `assessment_answers`, `announcements`, `notifications`

## Key Concepts
- Instructors are assigned cohorts (groups of learners enrolled in a product)
- Announcements broadcast messages to cohort learners
- Reminders create targeted notifications
- Assessment grading handles short-answer/manual-review questions
- Analytics provide completion trends, average scores, time-on-task
