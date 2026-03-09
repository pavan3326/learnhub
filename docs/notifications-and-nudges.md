# Notifications & Nudges — System Capability Guide

> **Last Updated:** March 9, 2026  
> **Covers:** In-app notifications, email notifications, automated triggers, admin broadcast, instructor actions

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Notification Types](#2-notification-types)
3. [Automated Triggers (System-Generated)](#3-automated-triggers-system-generated)
4. [Manual / Admin-Initiated Notifications](#4-manual--admin-initiated-notifications)
5. [Instructor-Initiated Notifications](#5-instructor-initiated-notifications)
6. [Email Notification System](#6-email-notification-system)
7. [User-Facing UI Components](#7-user-facing-ui-components)
8. [API Reference](#8-api-reference)
9. [Console-Wise Notification Matrix](#9-console-wise-notification-matrix)
10. [User Preference Controls](#10-user-preference-controls)
11. [Database Schema](#11-database-schema)
12. [Configuration & Environment Variables](#12-configuration--environment-variables)

---

## 1. Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│                        NOTIFICATION ENGINE                          │
│                                                                      │
│  ┌─────────────┐    ┌──────────────────────┐    ┌────────────────┐  │
│  │  Triggers    │───▶│ createNotification   │───▶│  notifications │  │
│  │  (auto/manual│    │ WithEmail()          │    │  table (in-app)│  │
│  └─────────────┘    └──────┬───────────────┘    └───────┬────────┘  │
│                            │                            │           │
│                            │ if emailTemplate           │ Polled by │
│                            │ && user prefs allow        │ bell icon │
│                            ▼                            │ (30s)     │
│                     ┌──────────────────┐                ▼           │
│                     │ email_notifications│         ┌──────────┐     │
│                     │ table (queued)    │         │  Top Bar  │     │
│                     └──────┬───────────┘         │  Bell UI  │     │
│                            │                      └──────────┘     │
│                            │ Every 60 seconds                       │
│                            ▼                                        │
│                     ┌──────────────────┐                            │
│                     │ Email Queue      │                            │
│                     │ Processor        │                            │
│                     │ (SendGrid/Resend)│                            │
│                     └──────────────────┘                            │
└──────────────────────────────────────────────────────────────────────┘
```

**Core Helper Function:** `createNotificationWithEmail()`
- Creates an in-app notification record in the `notifications` table
- Optionally queues an email notification if an `emailTemplate` is provided
- Checks the user's email preference (`user.{id}.notification.email` in `platform_settings`) before queueing email
- Gracefully skips email if the user has no email address

---

## 2. Notification Types

### In-App Notification Types

| Type | Icon | Description | Color Badge |
|------|------|-------------|-------------|
| `enrollment` | 📚 | Enrollment into a course/product | Blue |
| `completion` | 🎉 | Course, module, or path completion | Green |
| `achievement` | 🏆 | Badge earned, certification issued | Purple |
| `announcement` | 📢 | Admin broadcast, system updates, instructor posts | Amber |
| `reminder` | ⏰ | Learning nudges, grading reminders, streak alerts | Orange |
| `deadline` | ⚠️ | Approaching deadlines, license expiry, cert renewal | Red |

### Email Notification Types

| Type | Trigger | Template |
|------|---------|----------|
| `welcome` | New user created | Welcome email with "Browse Courses" CTA |
| `enrollment` | Learner enrolled in product | Enrollment confirmation with "Start Learning" CTA |
| `completion` | Product fully completed | Completion congratulations with "View Achievements" CTA |
| `credential_issued` | Badge or certification earned | Credential notification with "View Credentials" CTA |
| `announcement` | Admin broadcast | Custom subject/message from admin compose dialog |
| `reminder` | *(Not yet auto-triggered via email)* | — |
| `password_reset` | *(Template type defined, not yet implemented)* | — |

---

## 3. Automated Triggers (System-Generated)

These notifications fire automatically when specific user actions occur:

### 3.1 Enrollment Notification

| Field | Value |
|-------|-------|
| **Trigger** | Learner enrolls in a product (`POST /api/learner/product-enrollments`) |
| **Type** | `enrollment` |
| **Title** | `Enrolled: {Product Title}` |
| **Message** | `You've been enrolled in {Product Title}. Start learning now!` |
| **Link** | `/learn/product/{productId}` |
| **Email** | ✅ Enrollment email template (`generateEnrollmentEmail`) |
| **Recipients** | The enrolling learner |

### 3.2 Product Completion Notification

| Field | Value |
|-------|-------|
| **Trigger** | All modules in a product are completed (`checkAndUpdateModuleProductCompletion()`) |
| **Type** | `completion` |
| **Title** | `Completed: {Product Title}` |
| **Message** | `Congratulations! You've completed {Product Title}.` |
| **Link** | `/learn/product/{productId}` |
| **Email** | ✅ Completion email template (`generateCompletionEmail`) |
| **Recipients** | The learner who completed |

### 3.3 Badge Earned Notification

| Field | Value |
|-------|-------|
| **Trigger** | Assessment submission triggers credential check and badge is issued (`POST /api/learner/attempts/:attemptId/submit`) |
| **Type** | `achievement` |
| **Title** | `Badge Earned: {Badge Name}` |
| **Message** | `You've earned the "{Badge Name}" badge!` |
| **Link** | `/achievements` |
| **Email** | ✅ Credential email template (`generateCredentialEmail` with type `"badge"`) |
| **Recipients** | The learner who earned the badge |

### 3.4 Certification Earned Notification

| Field | Value |
|-------|-------|
| **Trigger** | Assessment submission triggers credential check and certification is issued |
| **Type** | `achievement` |
| **Title** | `Certification Earned: {Cert Name}` |
| **Message** | `You've earned the "{Cert Name}" certification!` |
| **Link** | `/certificates` |
| **Email** | ✅ Credential email template (`generateCredentialEmail` with type `"certification"`) |
| **Recipients** | The learner who earned the certification |

### 3.5 Welcome Notification (New User)

| Field | Value |
|-------|-------|
| **Trigger** | Admin creates a new user (`POST /api/admin/users`) |
| **Type** | `announcement` |
| **Title** | `Welcome to LearnHub!` |
| **Message** | `Your account has been created. Explore our course catalog to start learning.` |
| **Link** | `/catalog` |
| **Email** | ✅ Welcome email template (`generateWelcomeEmail`) |
| **Recipients** | The newly created user |

---

## 4. Manual / Admin-Initiated Notifications

### 4.1 Broadcast Notification

| Field | Value |
|-------|-------|
| **Trigger** | Admin composes and sends from Admin Console → Notifications page |
| **Endpoint** | `POST /api/admin/notifications/broadcast` |
| **Type** | `announcement` |
| **Audience** | `all` \| `learners` \| `instructors` \| `admins` |
| **Email** | ✅ Custom HTML email with admin's subject/message |
| **Audit** | Logged as `broadcast_notification` with subject, recipients, sentCount |

**Payload:**
```json
{
  "subject": "System Maintenance Notice",
  "message": "The platform will be down for maintenance...",
  "recipients": "all"
}
```

### 4.2 Notification Template Management

Admins can enable/disable automated notification templates from the Admin Console → Notifications page.

**Default Templates:**
| Template ID | Name | Description | Default |
|-------------|------|-------------|---------|
| `enrollment` | Enrollment Confirmation | Sent when a user is enrolled in a course | Enabled |
| `completion` | Course Completion | Sent when a user completes a course | Enabled |
| `achievement` | Achievement Earned | Sent when a user earns a badge or certification | Enabled |
| `reminder` | Learning Reminder | Periodic reminders for incomplete courses | Enabled |
| `deadline` | Deadline Approaching | Sent before enrollment or certification deadlines | Enabled |
| `welcome` | Welcome Email | Sent when a new user account is created | Enabled |

Template states are persisted via `platform_settings` with key pattern `notification.template.{templateId}`.

---

## 5. Instructor-Initiated Notifications

### 5.1 Cohort Announcement

| Field | Value |
|-------|-------|
| **Trigger** | Instructor creates announcement from Instructor Console → Announcements |
| **Endpoint** | `POST /api/instructor/announcements` |
| **Type** | `announcement` |
| **Recipients** | All members of the selected cohort (or instructor's own record if no cohort) |
| **Email** | ❌ In-app only |

**Payload:**
```json
{
  "title": "Week 3 Materials Available",
  "message": "The study materials for Week 3 have been uploaded...",
  "cohortId": "uuid",
  "cohortName": "Spring BFSI 2026"
}
```

### 5.2 Cohort Reminder

| Field | Value |
|-------|-------|
| **Trigger** | Instructor sends reminder to entire cohort |
| **Endpoint** | `POST /api/instructor/cohorts/:id/reminder` |
| **Type** | `reminder` |
| **Title** | `Reminder: {Cohort Name}` |
| **Link** | `/my-learning` |
| **Recipients** | All cohort members |
| **Email** | ❌ In-app only |

### 5.3 Individual Learner Reminder

| Field | Value |
|-------|-------|
| **Trigger** | Instructor sends reminder to a specific learner |
| **Endpoint** | `POST /api/instructor/learners/:userId/reminder` |
| **Type** | `reminder` |
| **Title** | `Learning Reminder` |
| **Link** | `/my-learning` |
| **Recipients** | Single learner |
| **Email** | ❌ In-app only |

---

## 6. Email Notification System

### Email Service Architecture

| Component | Details |
|-----------|---------|
| **Providers** | SendGrid (primary), Resend (fallback) |
| **Queue Table** | `email_notifications` |
| **Processor** | Runs every 60 seconds via `setInterval` in `server/index.ts` |
| **Batch Size** | 10 emails per processing cycle |
| **Retry** | Failed emails tracked with `retryCount` and `failureReason` |
| **Fallback** | If no provider configured, logs to console ("Would send to...") |

### Email Templates

| Template | Method | Subject | CTA Button |
|----------|--------|---------|------------|
| Welcome | `generateWelcomeEmail(user)` | "Welcome to LearnHub, {name}!" | Browse Courses |
| Enrollment | `generateEnrollmentEmail(user, courseName)` | "You're enrolled in: {course}" | Start Learning |
| Completion | `generateCompletionEmail(user, courseName)` | "Congratulations! You completed: {course}" | View Achievements |
| Credential | `generateCredentialEmail(user, credName, type)` | "You've earned: {credential}" | View Credentials |
| Broadcast | *(Inline template in broadcast handler)* | Custom subject | *(none)* |

### Email Status Lifecycle

```
pending → sent       (on successful delivery)
pending → failed     (on delivery failure, retryCount incremented)
```

---

## 7. User-Facing UI Components

### 7.1 Bell Icon (Top Bar)

**Location:** Top navigation bar, visible on all consoles  
**File:** `client/src/components/top-bar.tsx`

| Feature | Details |
|---------|---------|
| **Polling** | `GET /api/notifications?limit=5` every 30 seconds |
| **Unread Badge** | Red circle with count (shows "99+" for > 99) |
| **Dropdown** | Shows 5 most recent notifications |
| **Type Icons** | Emoji per type (📚 📢 🎉 🏆 ⏰ ⚠️) |
| **Unread Indicator** | Blue dot on unread notifications |
| **Mark All Read** | Button in dropdown header (CheckCheck icon) |
| **Click Action** | Marks notification as read + navigates to link |
| **Footer** | "View all notifications" → `/notifications` |

### 7.2 Notification Center Page

**Route:** `/notifications`  
**File:** `client/src/pages/learner/notifications.tsx`

| Feature | Details |
|---------|---------|
| **Filters** | All / Unread toggle |
| **Batch Action** | "Mark all as read" button |
| **Cards** | Type emoji, title (bold if unread), message, colored type badge, relative timestamp |
| **Delete** | Trash button per notification |
| **Click** | Marks as read + navigates to link |
| **Empty State** | Bell illustration with contextual text |
| **Pagination** | Loads up to 50 notifications |

### 7.3 Admin Notifications Page

**Route:** `/admin/notifications`  
**File:** `client/src/pages/admin/notifications.tsx`

| Feature | Details |
|---------|---------|
| **Compose** | Dialog with subject, message, audience selector (All/Learners/Instructors/Admins) |
| **Templates** | Toggle cards for 6 notification template types with enable/disable switches |
| **History** | Recent email notifications from DB with recipient, timestamp, status badge |
| **Status Badges** | Sent (green), Pending (yellow), Failed (red) |

---

## 8. API Reference

### User Notification Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/notifications` | Paginated notification list with unread count | User |
| `GET` | `/api/notifications/unread-count` | Lightweight unread count for bell badge | User |
| `PATCH` | `/api/notifications/:id/read` | Mark single notification as read | User |
| `PATCH` | `/api/notifications/mark-all-read` | Mark all notifications as read | User |
| `DELETE` | `/api/notifications/:id` | Delete a notification | User |

**Query Parameters for `GET /api/notifications`:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `limit` | number | 20 | Max results (capped at 50) |
| `offset` | number | 0 | Pagination offset |
| `unread` | "true" | — | Filter to unread only |

### Admin Notification Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/admin/notifications/broadcast` | Broadcast to users with email | Admin |
| `GET` | `/api/admin/notification-templates` | Get template toggle states | Admin |
| `PUT` | `/api/admin/notification-templates/:id` | Toggle template on/off | Admin |
| `GET` | `/api/admin/notification-history` | Recent email notification log | Admin |

### Instructor Notification Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/instructor/announcements` | List instructor announcements | Instructor |
| `POST` | `/api/instructor/announcements` | Create announcement for cohort | Instructor |
| `DELETE` | `/api/instructor/announcements/:id` | Delete announcement | Instructor |
| `POST` | `/api/instructor/cohorts/:id/reminder` | Send reminder to cohort | Instructor |
| `POST` | `/api/instructor/learners/:userId/reminder` | Send reminder to learner | Instructor |

### Preference Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/users/:id/notification-preferences` | Get user's notification prefs | User |
| `PUT` | `/api/users/:id/notification-preferences` | Update notification prefs | User |

---

## 9. Console-Wise Notification Matrix

### Learner Portal

| Notification | Type | Auto/Manual | Email | When |
|-------------|------|-------------|-------|------|
| Enrolled in course | `enrollment` | Auto | ✅ | On enrollment |
| Course/product completed | `completion` | Auto | ✅ | All modules done |
| Badge earned | `achievement` | Auto | ✅ | Assessment triggers badge |
| Certification earned | `achievement` | Auto | ✅ | Assessment triggers cert |
| Deadline approaching | `deadline` | Seeded | ❌ | *(Manual/future cron)* |
| Continue learning nudge | `reminder` | Seeded | ❌ | *(Manual/future cron)* |
| Instructor announcement | `announcement` | Manual | ❌ | Instructor sends |
| Instructor reminder | `reminder` | Manual | ❌ | Instructor sends |
| Admin broadcast | `announcement` | Manual | ✅ | Admin sends |
| Welcome | `announcement` | Auto | ✅ | Account created |

### Instructor Console

| Notification | Type | Auto/Manual | Email | When |
|-------------|------|-------------|-------|------|
| Learner completion milestone | `completion` | Seeded | ❌ | *(Future: auto on learner complete)* |
| Assessments awaiting grading | `reminder` | Seeded | ❌ | *(Future: auto when submitted)* |
| Cohort progress update | `completion` | Seeded | ❌ | *(Future: auto on threshold)* |
| New cohort assigned | `announcement` | Seeded | ❌ | *(Future: auto on cohort creation)* |
| Teaching milestone | `achievement` | Seeded | ❌ | *(Future: auto on count)* |
| Admin broadcast | `announcement` | Manual | ✅ | Admin sends |

### Admin Console

| Notification | Type | Auto/Manual | Email | When |
|-------------|------|-------------|-------|------|
| Platform milestones | `achievement` | Seeded | ❌ | *(Future: auto on thresholds)* |
| Compliance report due | `reminder` | Seeded | ❌ | *(Future: cron job)* |
| License renewal deadlines | `deadline` | Seeded | ❌ | *(Future: cron job)* |
| New users onboarded | `announcement` | Seeded | ❌ | *(Future: auto on bulk import)* |
| Audit log review | `reminder` | Seeded | ❌ | *(Future: weekly cron)* |
| System updates | `announcement` | Manual | ✅ | Admin sends broadcast |

### CMS Console

| Notification | Type | Auto/Manual | Email | When |
|-------------|------|-------------|-------|------|
| Content published | `announcement` | Seeded | ❌ | *(Future: auto on publish)* |
| Drafts pending review | `reminder` | Seeded | ❌ | *(Future: auto on workflow submit)* |
| Media re-upload needed | `reminder` | Seeded | ❌ | *(Future: auto on broken refs)* |
| Studio import available | `reminder` | Seeded | ❌ | *(Future: auto on new videos)* |
| Content version updates | `announcement` | Seeded | ❌ | *(Future: auto on version publish)* |

> **Legend:**  
> - **Auto** = System generates automatically when the event occurs  
> - **Manual** = Admin or instructor triggers manually  
> - **Seeded** = Example notifications seeded into DB; automated trigger can be added via cron or event hook  

---

## 10. User Preference Controls

Each user can control their notification delivery via the Settings page:

| Preference Key | Type | Default | Effect |
|---------------|------|---------|--------|
| `user.{id}.notification.email` | boolean | `true` | Master toggle for all email notifications |
| `user.{id}.notification.enrollment` | boolean | `true` | Enrollment email notifications |
| `user.{id}.notification.completion` | boolean | `true` | Completion email notifications |
| `user.{id}.notification.achievement` | boolean | `true` | Badge/cert email notifications |
| `user.{id}.notification.announcement` | boolean | `true` | Broadcast email notifications |
| `user.{id}.notification.reminder` | boolean | `true` | Reminder email notifications |

Preferences are stored in `platform_settings` with the `user.{id}.notification.` prefix. The `createNotificationWithEmail()` helper checks the master `email` preference before queueing any email.

> **Note:** In-app notifications are always delivered regardless of email preferences.

---

## 11. Database Schema

### `notifications` Table (In-App)

```sql
CREATE TABLE learnhub.notifications (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES learnhub.users(id),
  type          TEXT NOT NULL,           -- enrollment | deadline | completion | announcement | reminder | achievement
  title         VARCHAR(255) NOT NULL,
  message       TEXT NOT NULL,
  link          TEXT,                     -- Client-side route to navigate to
  is_read       BOOLEAN DEFAULT false,
  read_at       TIMESTAMPTZ,
  metadata      JSONB DEFAULT '{}',       -- Contextual data (productId, badgeName, etc.)
  created_at    TIMESTAMPTZ DEFAULT now()
);
```

### `email_notifications` Table (Email Queue)

```sql
CREATE TABLE learnhub.email_notifications (
  notification_id  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id     UUID REFERENCES learnhub.users(id),
  recipient_email  TEXT NOT NULL,
  recipient_name   TEXT,
  notification_type TEXT NOT NULL,        -- welcome | enrollment | completion | reminder | password_reset | announcement | credential_issued
  subject          TEXT NOT NULL,
  body_html        TEXT NOT NULL,
  body_text        TEXT,
  status           TEXT DEFAULT 'pending', -- pending | sent | failed | cancelled
  scheduled_at     TIMESTAMPTZ,
  sent_at          TIMESTAMPTZ,
  failed_at        TIMESTAMPTZ,
  failure_reason   TEXT,
  retry_count      INTEGER DEFAULT 0,
  metadata         JSONB DEFAULT '{}',
  created_at       TIMESTAMPTZ DEFAULT now()
);
```

---

## 12. Configuration & Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `SENDGRID_API_KEY` | No | SendGrid API key for email delivery |
| `RESEND_API_KEY` | No | Resend API key (fallback if SendGrid not set) |
| `EMAIL_FROM` | No | Sender email address (default: `noreply@learnhub.com`) |
| `EMAIL_FROM_NAME` | No | Sender display name (default: `LearnHub`) |
| `APP_URL` | No | Base URL for email CTAs (default: `http://localhost:5000`) |

> If neither `SENDGRID_API_KEY` nor `RESEND_API_KEY` is configured, the email queue processor logs "Would send to..." instead of actually sending, allowing development without email provider setup.

---

## Summary

| Metric | Count |
|--------|-------|
| In-app notification types | 6 |
| Email notification types | 7 |
| Automated triggers (live) | 5 (enrollment, completion, badge, certification, welcome) |
| Manual triggers | 4 (admin broadcast, instructor announcement, cohort reminder, learner reminder) |
| API endpoints | 16 |
| Email templates | 4 (welcome, enrollment, completion, credential) |
| UI components | 3 (bell icon, notification center, admin notifications page) |
| Email queue interval | 60 seconds |
| Bell polling interval | 30 seconds |
