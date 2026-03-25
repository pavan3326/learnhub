# LearnHub — UI Documentation

## Console Overview

LearnHub has 4 consoles, each with a role-based left sidebar navigation:

| Console | Roles | Route Prefix | Pages |
|---------|-------|-------------|-------|
| **Learner Portal** | learner | `/learn/*`, `/my-learning`, `/catalog` | 24 |
| **Instructor Console** | instructor | `/instructor/*` | 8 |
| **Admin Console** | admin | `/admin/*` | 24 |
| **CMS Console** | admin, instructor (with CMS role) | `/cms/*` | 21 |
| **Public** | unauthenticated | `/`, `/login` | 2 |

## Navigation Structure

### Learner Left Menu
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

### Instructor Left Menu
```
📊 Dashboard           → /instructor/dashboard
👥 My Cohorts          → /instructor/cohorts
📈 Progress            → /instructor/progress
📊 Insights            → /instructor/insights
📝 Grading             → /instructor/grading
📢 Announcements       → /instructor/announcements
```

### Admin Left Menu
```
📊 Dashboard           → /admin/dashboard
👤 Users               → /admin/users
🏢 Organizations       → /admin/organizations
🏬 Business Units      → /admin/business-units
👥 Cohorts             → /admin/cohorts
📚 Courses             → /admin/courses
📝 Enrollments         → /admin/enrollments
📊 Reports             → /admin/reports
🔔 Notifications       → /admin/notifications
🔗 Integrations        → /admin/integrations
📋 Audit Logs          → /admin/audit
📈 Adoption            → /admin/adoption
💬 Feedback            → /admin/feedback
⚙️ Settings            → /admin/settings
```

### CMS Left Menu
```
📊 Dashboard           → /cms
📦 Products            → /cms/products
📂 Modules             → /cms/modules
📄 Units               → /cms/units
🛤️ Paths               → /cms/paths
📝 Assessments         → /cms/assessments
🎮 SimStudio           → /cms/simstudio
🏅 Certifications      → /cms/certifications
🎖️ Badges              → /cms/badges
🖼️ Media Library       → /cms/media
🏷️ Taxonomy            → /cms/taxonomy
📋 Audit Trail         → /cms/audit-trail
📥 Studio Import       → /cms/studio-import
```
