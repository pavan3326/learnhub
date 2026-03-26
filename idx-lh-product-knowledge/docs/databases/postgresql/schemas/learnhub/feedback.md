# Feedback Schema — 4 Tables

## Tables

| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `unit_feedback` | Unit-level feedback | feedback |
| `course_completion_surveys` | End-of-course surveys | feedback |
| `instructor_feedback` | Instructor ratings | feedback |
| `platform_nps` | Net promoter score | feedback |

## Key Columns — `unit_feedback`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial PK | |
| `user_id` | integer FK | → `users.id` |
| `unit_id` | integer FK | → `cms_learning_units.id` |
| `rating` | integer | 1-5 stars |
| `comment` | text | nullable |
| `created_at` | timestamp | |

## Feedback Types

| Type | Trigger | Fields |
|------|---------|--------|
| Unit feedback | After unit completion | rating, comment |
| Completion survey | After product completion | multi-question JSON responses |
| Instructor feedback | After ILT/VILT session | rating, comment, session_id |
| Platform NPS | Periodic prompt | score (0-10), comment |

## Aggregation

- Unit & instructor ratings aggregated for display on catalog cards
- NPS calculated as `(promoters% - detractors%)` for admin dashboard
- Completion survey responses stored as JSONB for flexible question schemas
