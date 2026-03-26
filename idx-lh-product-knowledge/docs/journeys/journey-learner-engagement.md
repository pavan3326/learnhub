# Journey J14: Learner Engagement & Discovery

## Overview

A learner discovers content through the catalog and search, saves items to their wishlist, completes courses and leaves ratings and reviews, submits unit-level sentiment feedback, fills out course completion surveys (NPS), and manages notification preferences. This journey covers all learner-side engagement features beyond core learning progress.

## Consoles Involved

| Console | Role |
|---------|------|
| **Learner Portal** | All steps |

## Steps

### Step 1: Learner Searches for Content

- **Actor:** Learner
- **Screen:** `/search`
- **APIs:**
  - **Search:** `GET /api/search?q=portfolio+management&type=product`
  - **Suggestions:** `GET /api/search/suggestions?q=portf`
- **Service:** `search.ts`
- **Tables:** `cms_products`, `cms_learning_paths`, `cms_learning_units`
- **Business Logic:**
  - Full-text search across product titles, descriptions, tags
  - Returns results grouped by type: products, paths, units
  - Suggestions API returns partial matches for autocomplete
- **Result:** Search results page with matching products, paths, and units

### Step 2: Learner Browses Catalog

- **Actor:** Learner
- **Screen:** `/catalog`
- **API:** `GET /api/learner/courses`
- **Service:** `learner-core.ts`
- **Tables:** `cms_products`, `cms_product_enrollments`
- **Business Logic:**
  - Returns all published products
  - Includes enrollment status for current user (enrolled/not enrolled)
  - Supports filtering by difficulty, topic, duration
- **Result:** Grid view of product cards with difficulty badges, enrollment status

### Step 3: Learner Saves to Wishlist

- **Actor:** Learner
- **Screen:** Any product card → bookmark icon, or `/saved`
- **APIs:**
  - **Add:** `POST /api/learner/wishlist` → `{ "itemType": "product", "itemId": "product_uuid" }`
  - **List:** `GET /api/learner/wishlist`
  - **Remove (by ID):** `DELETE /api/learner/wishlist/:wishlistId`
  - **Remove (by item):** `DELETE /api/learner/wishlist/item/product/product_uuid`
- **Service:** `learner-engagement.ts`
- **Tables:** `learner_wishlist`
- **Item Types:** `product`, `path`, `unit`
- **Result:** Item bookmarked for later; visible on `/saved` page

### Step 4: Learner Views Course Detail

- **Actor:** Learner
- **Screen:** `/course/:id` or `/learn/product/:id`
- **APIs (parallel):**
  - `GET /api/learner/courses/:id` → product details with modules, units
  - `GET /api/courses/:id/rating` → rating statistics (avg, distribution)
  - `GET /api/courses/:id/reviews` → user reviews
  - `GET /api/cms/products/:productId/faqs` → linked FAQs
- **Service:** `learner-core.ts`, `reviews.ts`, `cms-taxonomy.ts`
- **Tables:** `cms_products`, `cms_modules`, `cms_learning_units`, `course_reviews`, `course_review_helpful`, `cms_faqs`
- **Result:** Product overview page with modules, ratings, reviews, FAQs

### Step 5: Learner Submits Course Review

- **Actor:** Learner (must have completed at least one unit)
- **Screen:** `/course/:id` → "Write Review" section
- **API:** `POST /api/courses/:courseId/reviews`
- **Request Body:**
```json
{
  "rating": 4,
  "title": "Excellent content on portfolio strategy",
  "body": "The real-world case studies were especially helpful...",
  "isAnonymous": false
}
```
- **Service:** `reviews.ts`
- **Tables:** `course_reviews`
- **Validation:**
  - Rating: 1-5 required
  - One review per user per course (upsert on duplicate)
- **Result:** Review visible to other learners on course detail page

### Step 6: Learner Marks Review as Helpful

- **Actor:** Learner
- **Screen:** `/course/:id` → reviews section → "Helpful" button
- **API:** `POST /api/reviews/:reviewId/helpful`
- **Service:** `reviews.ts`
- **Tables:** `course_review_helpful`
- **Business Logic:** Toggle — if already marked helpful, removes the mark
- **Result:** Helpful count incremented/decremented on review

### Step 7: Learner Submits Unit Feedback

- **Actor:** Learner (after completing or viewing a unit)
- **Screen:** `/learn/units/:id` → feedback widget at bottom
- **API:** `POST /api/feedback/units/:unitId`
- **Request Body:**
```json
{
  "sentiment": "positive",
  "tags": ["clear-explanation", "good-examples"],
  "comment": "Very clear explanation of asset allocation"
}
```
- **Query/Read:** `GET /api/feedback/units/:unitId` (user's own feedback)
- **Stats:** `GET /api/feedback/units/:unitId/stats` → aggregated sentiment distribution
- **Service:** `feedback.ts`
- **Tables:** `unit_feedback`
- **Sentiment Values:** `positive`, `negative`, `neutral`
- **Tag Options:** `clear-explanation`, `good-examples`, `too-long`, `too-short`, `confusing`, `outdated`, `needs-more-detail`
- **Result:** Quick sentiment captured; visible to admin in feedback dashboard

### Step 8: Learner Completes Course Survey

- **Actor:** Learner (triggered after completing all units in a product)
- **Screen:** Survey modal on product completion
- **API:** `POST /api/feedback/courses/:productId/survey`
- **Request Body:**
```json
{
  "npsScore": 9,
  "relevanceRating": 5,
  "difficultyRating": 3,
  "applicationAbility": 4,
  "wouldRecommend": true,
  "openFeedback": "Would love a follow-up course on advanced strategies",
  "completionDurationDays": 14
}
```
- **Query:** `GET /api/feedback/courses/:productId/survey` (user's own survey)
- **Stats:** `GET /api/feedback/courses/:productId/stats` → aggregated NPS, averages
- **Service:** `feedback.ts`
- **Tables:** `course_surveys`
- **NPS Score:** 0-10 (0-6 = detractor, 7-8 = passive, 9-10 = promoter)
- **Result:** Course-level feedback captured for admin analytics

### Step 9: Learner Manages Notification Preferences

- **Actor:** Learner
- **Screen:** `/settings` → Notification Preferences tab
- **APIs:**
  - **Read:** `GET /api/users/:id/notification-preferences`
  - **Update:** `PUT /api/users/:id/notification-preferences`
- **Request Body:**
```json
{
  "preferences": {
    "new_content": { "inApp": true, "email": true },
    "assessment_reminder": { "inApp": true, "email": false },
    "badge_earned": { "inApp": true, "email": true },
    "certificate_issued": { "inApp": true, "email": true },
    "forum_reply": { "inApp": true, "email": false },
    "system_announcement": { "inApp": true, "email": true }
  }
}
```
- **Service:** `notifications.ts`
- **Tables:** `notification_preferences`
- **Result:** Learner controls which notification types they receive via in-app and email channels

### Step 10: Learner Views Notification Center

- **Actor:** Learner
- **Screen:** `/notifications` or bell icon dropdown
- **APIs:**
  - **List:** `GET /api/notifications?page=1&limit=20`
  - **Unread Count:** `GET /api/notifications/unread-count`
  - **Mark Read:** `PATCH /api/notifications/:id/read`
  - **Mark All Read:** `PATCH /api/notifications/mark-all-read`
  - **Delete:** `DELETE /api/notifications/:id`
- **Service:** `notifications.ts`
- **Tables:** `notifications`
- **Notification Types:** `new_content`, `badge_earned`, `certificate_issued`, `assessment_result`, `forum_reply`, `enrollment`, `system_announcement`, `reminder`, `achievement`
- **Result:** Full notification inbox with filtering and bulk actions

### Step 11: Learner Views Learning History

- **Actor:** Learner
- **Screen:** `/history`
- **API:** `GET /api/learner/history`
- **Service:** `learner-core.ts`
- **Tables:** `cms_product_enrollments`, `cms_unit_progress`, `path_subscriptions`
- **Response:** Complete timeline of completed products and paths with dates, scores, and time spent
- **Result:** Chronological view of all completed learning

### Step 12: Learner Views Achievements

- **Actor:** Learner
- **Screen:** `/achievements`
- **APIs:**
  - Badges earned, points accumulated, milestones reached
  - Links to credential details and certificate downloads
- **Service:** `learner-progress.ts`
- **Tables:** `issued_badges`, `user_certificates`, `cms_badges`
- **Result:** Achievement showcase with badge gallery and point totals

### Step 13: Learner Updates Profile

- **Actor:** Learner
- **Screen:** `/settings`
- **APIs:**
  - **Update Profile:** `PUT /api/users/:id/profile` → `{ "name": "...", "email": "..." }`
  - **Upload Avatar:** `POST /api/users/:id/avatar` → multipart form data
  - **Change Password:** `POST /api/users/:id/change-password` → `{ "currentPassword": "...", "newPassword": "..." }`
- **Service:** `auth.ts`
- **Tables:** `users`
- **Password Validation:** Current password verified before accepting change
- **Result:** Profile updated with new info/avatar

### Step 14: Learner Takes Diagnostic Pre-Test

- **Actor:** Learner
- **Screen:** `/learn/diagnostic/:productId`
- **API:** Follows assessment lifecycle (see Journey J3) with type `diagnostic`
- **Service:** `learner-progress.ts`
- **Tables:** `cms_assessments`, `assessment_attempts`
- **Business Logic:**
  - Pre-test determines learner's existing knowledge level
  - Results may skip already-known units in the product
- **Result:** Learner receives personalized learning path based on pre-test performance

## Sequence Diagram

```
Learner          Server              Database
  │                 │                   │
  │ GET /search?q=  │                   │
  │ ───────────────►│ Full-text search  │
  │                 │ ─────────────────►│
  │ ◄───────────────│ { results }      │
  │                 │                   │
  │ POST /wishlist  │                   │
  │ ───────────────►│ INSERT wishlist   │
  │                 │ ─────────────────►│
  │                 │                   │
  │ POST /reviews   │                   │
  │ ───────────────►│ UPSERT review    │
  │                 │ ─────────────────►│
  │                 │                   │
  │ POST /feedback  │                   │
  │ ───────────────►│ INSERT feedback   │
  │                 │ ─────────────────►│
  │                 │                   │
  │ POST /survey    │                   │
  │ ───────────────►│ INSERT survey     │
  │                 │ ─────────────────►│
  │                 │                   │
  │ PUT /notification-preferences      │
  │ ───────────────►│ UPSERT prefs     │
  │                 │ ─────────────────►│
  │                 │                   │
  │ GET /history    │                   │
  │ ───────────────►│ SELECT progress   │
  │                 │ ─────────────────►│
  │ ◄───────────────│ { timeline }     │
```

## Tables Involved

| Table | Purpose |
|-------|---------|
| `learner_wishlist` | Bookmarked products, paths, units |
| `course_reviews` | Learner ratings and review text |
| `course_review_helpful` | Helpful flags on reviews |
| `unit_feedback` | Quick sentiment feedback per unit |
| `course_surveys` | Post-completion NPS surveys |
| `notification_preferences` | Per-user notification channel settings |
| `notifications` | In-app notification inbox |
| `cms_product_enrollments` | Enrollment records for history |
| `cms_unit_progress` | Unit completion for history timeline |
| `issued_badges` | Earned badges for achievements |
| `user_certificates` | Earned certificates |
| `users` | Profile data and avatar |
