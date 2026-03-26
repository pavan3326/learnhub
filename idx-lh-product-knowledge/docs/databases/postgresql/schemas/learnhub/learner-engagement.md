# Learner Engagement Schema — 12 Tables

## Tables

| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `assessment_attempts` | Quiz attempts + scores | learner-progress |
| `cms_unit_progress` | Unit completion tracking | learner-progress |
| `cms_path_progress` | Path completion tracking | learner-progress |
| `cms_product_enrollments` | Product enrollment records | learner-core |
| `user_wishlists` | Saved/bookmarked content | learner-engagement |
| `course_reviews` | Learner reviews/ratings | learner-engagement |
| `learner_notes` | Per-unit learner notes | learner-engagement |
| `user_points` | XP/gamification points | learner-engagement |
| `video_watch_progress` | Video playback tracking | learner-engagement |
| `document_view_progress` | Document read tracking | learner-engagement |
| `learning_calendar_events` | Calendar deadlines | learner-engagement |
| `learning_path_subscriptions` | Path subscriptions | learner-engagement |

## Key Columns — `assessment_attempts`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial PK | |
| `user_id` | integer FK | → `users.id` |
| `assessment_id` | integer FK | → `cms_assessments.id` |
| `score` | integer | percentage |
| `passed` | boolean | |
| `answers` | jsonb | serialized answers |
| `time_spent_seconds` | integer | |
| `started_at` | timestamp | |
| `completed_at` | timestamp | |

## Progress Tracking

```
cms_product_enrollments (enrolled_at, status)
  ├── cms_unit_progress (completed, completed_at, progress_pct)
  ├── cms_path_progress (completed, progress_pct)
  └── assessment_attempts (score, passed)
```

## Gamification

- `user_points`: earned XP with `source` (e.g., `unit_complete`, `assessment_pass`, `streak`)
- Points feed into leaderboard rankings
- Badge/cert issuance evaluated after point-granting events

## Media Progress

- `video_watch_progress`: stores `current_time`, `duration`, `completed` per video block
- `document_view_progress`: stores `pages_viewed`, `total_pages`, `completed` per document block
- Both enable resume-from-where-you-left-off behavior
