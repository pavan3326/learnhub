# LEARNER_ENGAGEMENT — Architecture

## Module Identity
- **File:** `server/modules/learner-engagement.ts`
- **Role:** Learner engagement features — wishlist, reviews, notes, gamification, calendar, profile, tips

## Database Tables
`wishlist`, `course_reviews`, `review_helpful_votes`, `path_subscriptions`, `learner_notes`, `user_points`, `user_badges`, `user_certificates`, `learner_calendar_events`, `tip_interactions`, `cms_daily_tips`

## Key Concepts
- Wishlist supports multiple item types (product, path, unit)
- Reviews are per-course with helpful voting
- Gamification: points earned on completion, badge earning, assessment pass
- Leaderboard: global ranking by total points
- Activity heatmap: daily login/completion counts for calendar visualization
