# Journey J8: Instructor Review & Grading

## Overview
An instructor reviews assessment attempts requiring manual grading, grades short-answer questions, monitors cohort progress, and sends targeted reminders.

## Steps

### Step 1: Instructor Opens Dashboard
- **Actor:** Instructor
- **Screen:** `/instructor/dashboard`
- **API:** `GET /api/instructor/stats`
- **Service:** `instructor.ts`
- **Tables:** `cohorts`, `cohort_members`, `assessment_attempts`
- **Result:** Dashboard with pending reviews count, active learners, completion stats

### Step 2: View Assessment Queue
- **Actor:** Instructor
- **Screen:** `/instructor/assessments`
- **API:** `GET /api/instructor/assessment-attempts` (status=needs_review)
- **Service:** `instructor.ts`
- **Tables:** `assessment_attempts`, `assessment_answers`
- **Result:** List of attempts needing manual grading

### Step 3: Review Individual Attempt
- **Actor:** Instructor
- **Screen:** `/instructor/assessments/:attemptId`
- **API:** `GET /api/instructor/assessment-attempts` (specific attempt details)
- **Service:** `instructor.ts`
- **Tables:** `assessment_attempts`, `assessment_answers`, `cms_assessment_questions`
- **Result:** Shows all answers, auto-graded scores, and ungraded short-answer questions

### Step 4: Grade Short-Answer Questions
- **Actor:** Instructor
- **API:** `PATCH /api/instructor/assessment-attempts/:attemptId/grade`
- **Service:** `instructor.ts`
- **Tables:** `assessment_answers`, `assessment_attempts`
- **Logic:** Assign points per answer → recalculate total → set status (passed/failed)

### Step 5: Check Cohort Progress
- **Actor:** Instructor
- **Screen:** `/instructor/cohorts/:id`
- **API:** `GET /api/instructor/cohorts/:id/learners`
- **Service:** `instructor.ts`
- **Tables:** `cohort_members`, `cms_unit_progress`
- **Result:** Per-learner progress breakdown

### Step 6: Send Reminder to Lagging Learners
- **Actor:** Instructor
- **API:** `POST /api/instructor/learners/:userId/reminder` or `POST /api/instructor/cohorts/:id/reminder`
- **Service:** `instructor.ts`
- **Tables:** `notifications`
- **Result:** Targeted notification sent

### Step 7: Post Announcement
- **Actor:** Instructor
- **API:** `POST /api/instructor/announcements`
- **Service:** `instructor.ts`
- **Tables:** `announcements`, `notifications`
- **Result:** Announcement broadcast to cohort members

## Sequence Diagram

```
Instructor      Server              Database
  │                │                   │
  │ GET /stats     │                   │
  │ ──────────────►│ SELECT cohorts, attempts
  │                │ ─────────────────►│
  │ ◄──────────────│ { pendingReviews: N }
  │                │                   │
  │ GET attempts   │                   │
  │ ──────────────►│ SELECT needs_review
  │                │ ─────────────────►│
  │ ◄──────────────│ [ attempts... ]   │
  │                │                   │
  │ PATCH /grade   │                   │
  │ ──────────────►│ UPDATE answers    │
  │                │ ─────────────────►│
  │                │ RECALCULATE score │
  │                │ UPDATE attempt    │
  │                │ ─────────────────►│
  │                │ CHECK credentials │
  │                │ ─────────────────►│
  │ ◄──────────────│ { status: passed }│
```
