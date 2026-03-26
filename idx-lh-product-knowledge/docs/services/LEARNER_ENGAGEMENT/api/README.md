# LEARNER_ENGAGEMENT — API Reference

> **Module:** `server/modules/learner-engagement.ts` | **Endpoints:** 27

## Wishlist

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/learner/wishlist` | Get wishlist |
| POST | `/api/learner/wishlist` | Add item |
| DELETE | `/api/learner/wishlist/:wishlistId` | Remove by ID |
| DELETE | `/api/learner/wishlist/item/:itemType/:itemId` | Remove by item |

## Reviews & Ratings

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/courses/:courseId/reviews` | Course reviews |
| GET | `/api/courses/:courseId/rating` | Average rating |
| POST | `/api/courses/:courseId/reviews` | Submit review |
| POST | `/api/reviews/:reviewId/helpful` | Mark helpful |

## Path Subscriptions

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/learner/path-subscriptions` | Subscribed paths |
| POST | `/api/learner/path-subscriptions` | Subscribe |
| DELETE | `/api/learner/path-subscriptions/:pathId` | Unsubscribe |

## Study Notes

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/learner/notes` | All notes |
| POST | `/api/learner/notes` | Create note |
| PUT | `/api/learner/notes/:noteId` | Update note |
| DELETE | `/api/learner/notes/:noteId` | Delete note |

## Gamification

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/learner/points` | Point balance |
| GET | `/api/leaderboard` | Global leaderboard |
| GET | `/api/learner/achievements` | Badges and certs |

## Calendar

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/learner/calendar` | Calendar events |
| POST | `/api/learner/calendar` | Create event |
| PUT | `/api/learner/calendar/:eventId` | Update event |

## Profile & Analytics

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/learner/extended-stats` | Extended stats |
| GET | `/api/learner/profile` | Learner profile |
| POST | `/api/learner/profile` | Update profile |
| GET | `/api/learner/activity-heatmap` | Activity heatmap |

## Daily Tips

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/learner/daily-tips` | Today's tips |
| POST | `/api/learner/tip-interactions` | Record interaction |
