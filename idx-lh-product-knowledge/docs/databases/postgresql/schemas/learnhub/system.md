# System Schema — 5 Tables

## Tables

| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `audit_log` | Audit trail | admin |
| `activity_events` | User activity events | admin |
| `email_notifications` | Email send log | notifications |
| `certificate_assets` | Generated PDF files | cms-credentials |
| `strapi_sync_log` | Legacy Strapi sync log | — |

## Key Columns — `audit_log`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial PK | |
| `user_id` | integer FK | → `users.id` |
| `action` | text | e.g., `product.publish`, `user.create` |
| `entity_type` | text | target entity type |
| `entity_id` | integer | target entity ID |
| `details` | jsonb | action metadata |
| `ip_address` | text | |
| `created_at` | timestamp | |

## Activity Events

- `activity_events` captures learner activity for analytics
- Events: `login`, `unit_view`, `assessment_start`, `assessment_complete`, `video_play`
- Used by admin reports and dashboard widgets

## Email Notifications

- `email_notifications` logs all outbound emails
- Tracks `recipient`, `subject`, `status` (`queued`, `sent`, `failed`), `sent_at`
- Used for audit and retry logic

## Certificate Assets

- `certificate_assets` stores generated PDF certificate files
- Links to `issued_certifications` via `certification_id`
- Stores `file_url`, `generated_at`, `template_id`

## Legacy

- `strapi_sync_log` tracks migration state from Strapi CMS
- Read-only — no longer written to after migration completion
