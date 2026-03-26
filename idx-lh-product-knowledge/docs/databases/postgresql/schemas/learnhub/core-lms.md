# Core LMS Schema — 14 Tables

## Tables

| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `users` | User accounts with role (learner/instructor/admin) | auth, admin |
| `user_sessions` | Session store for auth | auth |
| `platform_settings` | Key-value settings | admin |
| `courses` | Legacy Strapi-linked courses | learner-core |
| `modules` | Legacy Strapi-linked modules | learner-core |
| `lessons` | Legacy Strapi-linked lessons | learner-core |
| `course_prerequisites` | Course prereq rules | learner-core |
| `enrollments` | Legacy course enrollments | admin, learner-core |
| `module_progress` | Legacy module progress | learner-progress |
| `lesson_progress` | Legacy lesson progress | learner-progress |
| `certificates` | Legacy certificates | learner-core |
| `achievements` | Achievement definitions | admin |
| `user_achievements` | Earned achievements | learner-engagement |
| `notifications` | User notifications | notifications |

## Key Columns — `users`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial PK | |
| `username` | text | unique |
| `email` | text | unique |
| `password` | text | bcrypt hash |
| `role` | text | `learner`, `instructor`, `admin` |
| `full_name` | text | |
| `avatar_url` | text | nullable |
| `created_at` | timestamp | default `now()` |

## Relationships

- `user_sessions.user_id` → `users.id`
- `enrollments.user_id` → `users.id`
- `enrollments.course_id` → `courses.id`
- `module_progress.user_id` → `users.id`
- `lesson_progress.user_id` → `users.id`
- `notifications.user_id` → `users.id`

## Notes

- Legacy tables (`courses`, `modules`, `lessons`, `enrollments`) originated from Strapi migration
- CMS-native content uses `cms_products` / `cms_modules` / `cms_learning_units` instead
- `platform_settings` stores global config as key-value pairs (e.g., `theme`, `main_color`)
