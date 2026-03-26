# FEEDBACK — Architecture

## Module Identity
- **File:** `server/modules/feedback.ts`
- **Role:** Multi-level feedback collection — unit ratings, course surveys, instructor feedback, NPS

## Database Tables
`unit_feedback`, `course_completion_surveys`, `instructor_feedback`, `platform_nps`

## Key Concepts
- 4 feedback types: unit-level, course survey, instructor, NPS
- NPS eligibility: checked per-user to avoid survey fatigue
- Admin analytics aggregate feedback across all types
- NPS classification: promoter (9-10), passive (7-8), detractor (0-6)
