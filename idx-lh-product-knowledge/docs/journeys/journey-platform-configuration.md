# Journey J15: Platform Configuration & Monitoring

## Overview

An admin configures platform-wide settings (session timeouts, branding, banners), monitors system health across critical services (database, storage, email, AI, sessions), reviews adoption metrics and engagement trends, manages assessment attempts across the platform, and triggers credential backfill operations for retroactive badge/certificate issuance.

## Consoles Involved

| Console | Role |
|---------|------|
| **Admin Console** | All steps |

## Steps

### Step 1: Admin Views System Health

- **Actor:** Admin
- **Screen:** `/admin/dashboard` → Health panel
- **API:** `GET /api/admin/health`
- **Auth:** Public endpoint (used by monitoring tools too)
- **Response:**
```json
{
  "database": "healthy",
  "fileStorage": "healthy",
  "email": "degraded",
  "ai": "healthy",
  "sessionStore": "healthy",
  "storageProvider": "local"
}
```
- **Health Checks Performed:**
  - **Database:** Executes `SELECT 1` on PostgreSQL
  - **File Storage:** `fs.existsSync()` for local; attempts asset list for cloud (S3/GCS)
  - **Email:** Checks `emailService.isConfigured` flag
  - **AI:** Verifies `OPENAI_API_KEY` environment variable is set
  - **Session Store:** `SELECT count(*) FROM "session"` on PostgreSQL session table
- **Storage Providers:** `local`, `s3`, `gcs`, `replit`
- **Statuses:** `healthy` (fully operational), `degraded` (partially working), `down` (unavailable)
- **Result:** Health status cards with color coding (green/yellow/red)

### Step 2: Admin Views Platform Analytics

- **Actor:** Admin
- **Screen:** `/admin/dashboard`
- **APIs (parallel):**
  - `GET /api/admin/stats` → `{ totalUsers, totalEnrollments, activeUsers, completionRate, overdueCount }`
  - `GET /api/admin/analytics?from=2025-01-01&to=2025-06-30` → comprehensive time-range analytics
  - `GET /api/admin/role-counts` → user distribution by role
  - `GET /api/admin/product-enrollment-stats` → enrollment stats by product
- **Service:** `admin.ts`
- **Tables:** `users`, `cms_product_enrollments`, `assessment_attempts`, `cms_unit_progress`
- **Result:** KPI cards, charts, and trend visualizations

### Step 3: Admin Views Real-Time Pulse

- **Actor:** Admin
- **Screen:** `/admin/dashboard` → Pulse widget
- **API:** `GET /api/admin/pulse-stats`
- **Auth:** System role `admin` or `bu_admin`
- **Response:**
```json
{
  "activeNow": 42,
  "enrollmentTrend": [
    { "date": "2025-06-01", "count": 15 },
    { "date": "2025-06-02", "count": 22 }
  ],
  "completionTrend": [
    { "date": "2025-06-01", "count": 8 }
  ],
  "scoreTrend": [
    { "date": "2025-06-01", "avg_score": 78.5 }
  ],
  "badgeTrend": [
    { "date": "2025-06-01", "count": 3 }
  ]
}
```
- **Business Logic:**
  - **Active Now:** Distinct user sessions in last 15 minutes
  - **Enrollment Trend:** 7-day daily enrollment counts
  - **Completion Trend:** 28-day daily unit completion counts
  - **Score Trend:** 28-day daily average assessment scores
  - **Badge Trend:** 30-day daily badge issuance counts
- **Result:** Real-time engagement dashboard with sparkline charts

### Step 4: Admin Views Adoption Metrics

- **Actor:** Admin
- **Screen:** `/admin/adoption`
- **APIs:**
  - `GET /api/admin/adoption/overview` → platform adoption KPIs
  - `GET /api/admin/adoption/learners` → individual learner adoption stats
  - `GET /api/admin/adoption/learners/:userId` → single learner deep dive
- **Service:** `admin.ts`
- **Tables:** `users`, `cms_product_enrollments`, `cms_unit_progress`, `activity_events`
- **Metrics:** Registration rate, first-login rate, first-completion rate, return rate, course adoption by product
- **Result:** Adoption funnel visualization showing drop-off at each stage

### Step 5: Admin Reviews Activity Insights

- **Actor:** Admin
- **Screen:** `/admin/learner-activity`
- **APIs:**
  - `GET /api/admin/activity-events?userId=...&eventType=login&fromDate=...&toDate=...&limit=50&offset=0`
  - `GET /api/admin/activity-insights?days=30`
- **Activity Event Types:** `login`, `logout`, `complete_unit`, `submit_assessment`, `earn_badge`, `earn_certificate`, `complete_questionnaire`, `enroll`, `view_content`
- **Insights Response:**
```json
{
  "trend": [
    { "date": "2025-06-01", "count": 156 }
  ],
  "topLearners": [
    { "userId": "...", "name": "Sonal Mehta", "eventCount": 45 }
  ],
  "inactiveLearners": [
    { "id": "...", "name": "Manish Kumar", "email": "...", "lastActivity": null }
  ]
}
```
- **Service:** `admin.ts`
- **Tables:** `activity_events`
- **Business Logic:** Daily trend (grouped by date), top 10 most active learners, inactive learners (limit 10) with zero events in period
- **Result:** Activity timeline, top-performer list, and at-risk learner identification

### Step 6: Admin Configures Platform Settings

- **Actor:** Admin
- **Screen:** `/admin/settings`
- **APIs:**
  - **Read:** `GET /api/admin/platform-settings?prefix=session.`
  - **Update:** `PUT /api/admin/platform-settings`
- **Request Body:**
```json
{
  "settings": [
    { "key": "session.idle_timeout_minutes", "value": "30" },
    { "key": "session.absolute_timeout_hours", "value": "12" },
    { "key": "session.max_concurrent", "value": "3" },
    { "key": "session.warning_before_minutes", "value": "5" },
    { "key": "banner.enabled", "value": "true" },
    { "key": "banner.message", "value": "System maintenance scheduled for Sunday" },
    { "key": "banner.type", "value": "warning" },
    { "key": "banner.dismissible", "value": "true" },
    { "key": "branding.logo_url", "value": "/assets/logo.png" },
    { "key": "branding.primary_color", "value": "#1E40AF" }
  ]
}
```
- **Service:** `admin.ts`
- **Tables:** `platform_settings`
- **Allowed Prefixes:** `session.`, `cms.`, `platform.`, `branding.`, `password.`, `registration.`, `notification.template.`, `banner.`
- **Validation:** Unknown prefix → 400 error
- **Audit:** Logged
- **Result:** Platform behavior updated — session timeouts, banners, branding applied immediately

### Step 7: Admin Configures System Banner

- **Actor:** Admin
- **Screen:** `/admin/settings` → Banner section
- **API:** `PUT /api/admin/platform-settings`
- **Settings:**
  - `banner.enabled` — Show/hide system banner
  - `banner.message` — Banner text content
  - `banner.type` — `info`, `warning`, `error`, `success`
  - `banner.dismissible` — Whether users can dismiss
- **Public Consumption:** `GET /api/public/banner` (unauthenticated) → used by landing page
- **Result:** System-wide banner displayed on all pages (or landing page only)

### Step 8: Admin Manages Assessment Attempts

- **Actor:** Admin
- **Screen:** `/admin/reports` or assessment management view
- **APIs:**
  - **List:** `GET /api/admin/assessment-attempts` → all attempts across platform
  - **Delete:** `DELETE /api/admin/assessment-attempts/:attemptId`
- **Service:** `admin.ts`
- **Tables:** `assessment_attempts`, `assessment_answers`
- **Use Cases:**
  - Delete corrupted or test attempts
  - Review attempt patterns across the platform
  - Investigate grading disputes
- **Result:** Admin can audit and manage all assessment submissions

### Step 9: Admin Triggers Credential Backfill

- **Actor:** Admin
- **Screen:** Admin dashboard or credentials management → "Backfill Credentials" button
- **API:** `POST /api/admin/credentials/backfill?dryRun=true`
- **Auth:** System role `admin` required
- **Business Logic:**
  1. **Dry Run Mode** (`dryRun=true`): Evaluates all badge/cert rules for all active users without persisting
  2. Fetches all published badges with rules + all certifications with rules
  3. For each user × each rule: checks if eligibility criteria met AND credential not already issued
  4. **Rule Types Evaluated:**
     - `assessment_pass` — checks `assessment_attempts` for passing score
     - `unit_complete` — checks `cms_unit_progress` for completed status
     - `path_complete` — checks `cms_path_progress` for all units completed
  5. **Live Run** (`dryRun=false`): Issues all qualifying credentials
     - Inserts `issued_badges` / `issued_certifications`
     - Sends achievement notification + email for each
     - Logs audit entry
- **Response:**
```json
{
  "dryRun": true,
  "issued": 7,
  "details": [
    { "type": "badge", "user": "Sonal Mehta", "credential": "Portfolio Mastery" },
    { "type": "certification", "user": "Manish Kumar", "credential": "Wealth Advisory Expert" }
  ]
}
```
- **Tables:** `cms_badges`, `cms_badge_rules`, `cms_certifications`, `cms_certification_rules`, `cms_unit_progress`, `assessment_attempts`, `cms_path_progress`, `issued_badges`, `issued_certifications`, `notifications`
- **Result:** All retroactively eligible credentials issued with notifications

### Step 10: Admin Sends Broadcast Notification

- **Actor:** Admin
- **Screen:** `/admin/notifications`
- **API:** `POST /api/admin/notifications/broadcast`
- **Request Body:**
```json
{
  "title": "New Learning Content Available",
  "message": "Check out the new Wealth Management certification path!",
  "type": "system_announcement",
  "targetRole": "learner",
  "targetOrgId": null
}
```
- **Service:** `notifications.ts`
- **Tables:** `notifications`
- **Targeting:** All users, specific role, specific organization
- **Result:** Notification delivered to all matching users' inboxes

## Sequence Diagram

```
Admin            Server              Database          Email
  │                 │                   │                │
  │ GET /health     │                   │                │
  │ ───────────────►│ SELECT 1         │                │
  │                 │ ─────────────────►│                │
  │                 │ Check email cfg   │                │
  │                 │ Check OPENAI_KEY  │                │
  │ ◄───────────────│ { statuses }     │                │
  │                 │                   │                │
  │ GET /pulse-stats│                   │                │
  │ ───────────────►│ AGGREGATE trends  │                │
  │                 │ ─────────────────►│                │
  │ ◄───────────────│ { activeNow, trends }             │
  │                 │                   │                │
  │ PUT /platform-settings             │                │
  │ ───────────────►│ UPSERT settings  │                │
  │                 │ ─────────────────►│                │
  │                 │ LOG audit        │                │
  │                 │ ─────────────────►│                │
  │                 │                   │                │
  │ POST /credentials/backfill         │                │
  │ ───────────────►│ EVALUATE rules   │                │
  │                 │ ─────────────────►│ (all rules)   │
  │                 │ INSERT credentials│                │
  │                 │ ─────────────────►│                │
  │                 │ SEND notifications────────────────►│
  │ ◄───────────────│ { issued: 7 }    │                │
```

## Tables Involved

| Table | Purpose |
|-------|---------|
| `platform_settings` | Key-value configuration (sessions, branding, banners) |
| `activity_events` | User engagement event log |
| `assessment_attempts` | Platform-wide assessment submissions |
| `audit_logs` | Administrative action audit trail |
| `notifications` | Broadcast and system notifications |
| `issued_badges` | Backfill-issued badge records |
| `issued_certifications` | Backfill-issued certification records |
| `session` | Session store for active-now counts |
