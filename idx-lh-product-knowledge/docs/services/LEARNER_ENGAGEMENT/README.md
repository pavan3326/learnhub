# Service: LEARNER_ENGAGEMENT

## Module
`server/modules/learner-engagement.ts`

## Purpose
Learner engagement features — wishlist, course reviews/ratings, learning path subscriptions, study notes, gamification (points, leaderboard, achievements), calendar, profile management, activity heatmap, and daily tips.

## Endpoints (27)

### Wishlist
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/learner/wishlist` | Get learner's wishlist |
| POST | `/api/learner/wishlist` | Add item to wishlist |
| DELETE | `/api/learner/wishlist/:wishlistId` | Remove by wishlist ID |
| DELETE | `/api/learner/wishlist/item/:itemType/:itemId` | Remove by item type + ID |

### Reviews & Ratings
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/courses/:courseId/reviews` | Get course reviews |
| GET | `/api/courses/:courseId/rating` | Get average rating |
| POST | `/api/courses/:courseId/reviews` | Submit review |
| POST | `/api/reviews/:reviewId/helpful` | Mark review as helpful |

### Path Subscriptions
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/learner/path-subscriptions` | Get subscribed paths |
| POST | `/api/learner/path-subscriptions` | Subscribe to path |
| DELETE | `/api/learner/path-subscriptions/:pathId` | Unsubscribe from path |

### Study Notes
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/learner/notes` | Get all notes |
| POST | `/api/learner/notes` | Create note |
| PUT | `/api/learner/notes/:noteId` | Update note |
| DELETE | `/api/learner/notes/:noteId` | Delete note |

### Gamification
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/learner/points` | Get point balance and history |
| GET | `/api/leaderboard` | Global leaderboard |
| GET | `/api/learner/achievements` | Badges and certificates earned |

### Calendar
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/learner/calendar` | Get calendar events |
| POST | `/api/learner/calendar` | Create study event |
| PUT | `/api/learner/calendar/:eventId` | Update event |

### Profile & Analytics
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/learner/extended-stats` | Extended learning stats |
| GET | `/api/learner/profile` | Get learner profile |
| POST | `/api/learner/profile` | Update learner profile |
| GET | `/api/learner/activity-heatmap` | Activity heatmap data |

### Daily Tips
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/learner/daily-tips` | Get today's tips |
| POST | `/api/learner/tip-interactions` | Record tip interaction (liked, dismissed) |

## Auth
All endpoints require authenticated learner session.

## Dependencies
- Tables: `wishlist`, `course_reviews`, `review_helpful_votes`, `path_subscriptions`, `learner_notes`, `user_points`, `user_badges`, `user_certificates`, `learner_calendar_events`, `tip_interactions`, `cms_daily_tips`
