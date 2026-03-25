# Service: FEEDBACK

## Module
`server/modules/feedback.ts`

## Purpose
Multi-level feedback collection — unit-level ratings, course surveys, instructor feedback, and NPS (Net Promoter Score). Powers quality analytics for admins.

## Endpoints (15)

### Unit Feedback
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/feedback/units/:unitId` | Submit unit feedback (rating + comment) |
| GET | `/api/feedback/units/:unitId` | Get feedback for a unit |
| GET | `/api/feedback/units/:unitId/stats` | Aggregated unit feedback stats |

### Course Surveys
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/feedback/courses/:productId/survey` | Submit course completion survey |
| GET | `/api/feedback/courses/:productId/survey` | Get survey responses |
| GET | `/api/feedback/courses/:productId/stats` | Course survey statistics |

### Instructor Feedback
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/feedback/instructors/:instructorId/cohorts/:cohortId` | Submit instructor feedback |
| GET | `/api/feedback/instructors/:instructorId/stats` | Instructor feedback stats |
| GET | `/api/feedback/cohorts/:cohortId` | Get all feedback for a cohort |

### NPS (Net Promoter Score)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/feedback/nps` | Submit NPS response (0-10 score + comment) |
| GET | `/api/feedback/nps/me` | Get current user's NPS history |
| GET | `/api/feedback/nps/eligibility` | Check if user is eligible for NPS prompt |

### Admin Analytics
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/feedback/nps-stats` | NPS stats (promoters, detractors, passive) |
| GET | `/api/admin/feedback/unit-feedback` | All unit feedback (admin view) |
| GET | `/api/admin/feedback/course-surveys` | All course surveys (admin view) |

## Auth
Learner endpoints require authenticated user. Admin endpoints require admin role.

## Dependencies
- Tables: `unit_feedback`, `course_surveys`, `instructor_feedback`, `nps_responses`
