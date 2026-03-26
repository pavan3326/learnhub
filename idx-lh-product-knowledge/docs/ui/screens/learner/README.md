# Learner Portal — Screen Documentation

> 24 routes | Role: `learner` | Prefix: `/learn/*`, `/my-learning`, `/catalog`

## Routes

| Route | Component | Purpose |
|-------|-----------|---------|
| `/learn/dashboard` | `pages/learner/dashboard.tsx` | Continue learning, progress KPIs, recent activity |
| `/my-learning` | `pages/learner/my-learning.tsx` | Enrolled products grid with progress |
| `/catalog` | `pages/learner/catalog.tsx` | Browse & enroll in available products |
| `/paths` | `pages/learner/paths.tsx` | Learning paths catalog |
| `/path/:id` | `pages/learner/path-detail.tsx` | Path units with progress tracking |
| `/learn/product/:id` | `pages/learner/cms-product-view.tsx` | Product academy view (modules → units) |
| `/learn/units/:id` | `pages/learner/cms-unit-viewer.tsx` | Unit content viewer (blocks, SCORM, video) |
| `/learn/assessments/:id/take` | `pages/learner/assessment-take.tsx` | Take assessment (quiz UI) |
| `/learn/assessments/:assessmentId/results/:attemptId` | `pages/learner/assessment-results.tsx` | View attempt results |
| `/learn/simulations/:id` | `pages/learner/simulation-player.tsx` | Interactive simulation player |
| `/learn/diagnostic/:productId` | `pages/learner/diagnostic-quiz.tsx` | Diagnostic pre-assessment |
| `/forums` | `pages/learner/forums.tsx` | Discussion forum list |
| `/forums/:forumId` | `pages/learner/forum-detail.tsx` | Forum threads |
| `/threads/:threadId` | `pages/learner/thread-detail.tsx` | Thread with replies |
| `/search` | `pages/learner/search.tsx` | Global content search |
| `/saved` | `pages/learner/saved.tsx` | Wishlisted/bookmarked items |
| `/history` | `pages/learner/history.tsx` | Completed courses & paths |
| `/achievements` | `pages/learner/achievements.tsx` | Earned badges & certifications |
| `/certificates` | `pages/learner/certificates.tsx` | Issued certificates (download PDF) |
| `/settings` | `pages/learner/settings.tsx` | Profile, preferences |
| `/notifications` | `pages/learner/notifications.tsx` | Notification inbox |
| `/help` | `pages/learner/help.tsx` | FAQs, glossary, tips |
| `/course/:id` | `pages/learner/course-detail.tsx` | Legacy course detail |
| `/lesson/:id` | `pages/learner/lesson-viewer.tsx` | Legacy lesson viewer |

## Key Screens

### Dashboard (`/learn/dashboard`)
- **Continue Learning** card (last accessed unit)
- **Progress KPIs**: enrolled, in-progress, completed counts
- **Recent Activity** timeline
- **Upcoming Deadlines** list
- **Achievements** preview (latest badges)
- **Activity Heatmap** calendar visualization
- **Daily Tips** carousel

### Product View (`/learn/product/:id`)
- **Hero Strip**: product title, thumbnail, progress bar
- **Module Accordion**: expandable modules with unit list
- **Sticky Sidebar**: enrollment status, assessment link
- **Mobile Bottom Bar**: continue/enroll CTA

### Assessment Take (`/learn/assessments/:id/take`)
- **Question navigator**: numbered question pills
- **Question types**: MCQ, multi-select, true/false, fill-blank, matching
- **Timer** (if time-limited)
- **Auto-save** every change
- **Submit confirmation** dialog

### Unit Viewer (`/learn/units/:id`)
- **Block renderer**: rich text, video player, file viewer, code blocks
- **SCORM iframe**: embedded SCORM content
- **Progress controls**: mark complete, next unit
- **Notes panel**: per-unit study notes
- **Feedback widget**: rating + comment

## Navigation Menu

```
📊 Dashboard           → /learn/dashboard
📚 My Learning         → /my-learning
🔍 Catalog             → /catalog
🛤️ Learning Paths      → /paths
💬 Forums              → /forums
🔎 Search              → /search
📌 Saved               → /saved
📜 History             → /history
🏆 Achievements        → /achievements
📄 Certificates        → /certificates
⚙️ Settings            → /settings
🔔 Notifications       → /notifications
❓ Help                → /help
```
