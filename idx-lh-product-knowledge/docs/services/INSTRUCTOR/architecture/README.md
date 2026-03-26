# INSTRUCTOR — Architecture

## Module Identity
- **File:** `server/modules/instructor.ts`
- **Role:** Instructor console — cohort management, progress monitoring, announcements, grading

## Database Tables
`cohorts`, `cohort_members`, `cms_unit_progress`, `assessment_attempts`, `assessment_answers`, `announcements`, `notifications`

## Key Concepts
- Instructors are assigned cohorts (groups of learners enrolled in a product)
- Announcements broadcast messages to cohort learners
- Reminders create targeted notifications
- Assessment grading handles short-answer/manual-review questions
- Analytics provide completion trends, average scores, time-on-task
