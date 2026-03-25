# Journey J3: Assessment Lifecycle

## Overview
A learner starts an assessment, answers randomized questions from a pool, submits, receives auto-grading or waits for manual review, and the result feeds into progress/credential logic.

## Steps

### Step 1: Learner Opens Assessment Unit
- **Actor:** Learner
- **Screen:** `/learn/unit/:unitId` (assessment type unit)
- **API:** `GET /api/learner/assessments/:id`
- **Service:** `learner-progress.ts` → `storage.getAssessmentWithQuestionsForLearner()`
- **Tables:** `cms_assessments`, `cms_assessment_questions`, `assessment_attempts`
- **Logic:** If in-progress attempt exists, restore its `questionSnapshot`. Otherwise return full question set.

### Step 2: Start Attempt
- **Actor:** Learner
- **Screen:** "Start Assessment" button
- **API:** `POST /api/learner/assessments/:id/start`
- **Service:** `learner-progress.ts`
- **Tables:** `assessment_attempts`
- **Logic:**
  1. Check `maxAttempts` — reject if exhausted
  2. Check for existing in-progress attempt — return it if found
  3. Select question pool: if `questionPoolSize` is set, Fisher-Yates shuffle → take N; store IDs as `questionSnapshot`
  4. Insert attempt with status=`in_progress`, `startedAt`, `questionSnapshot`

### Step 3: Answer Questions
- **Actor:** Learner
- **Screen:** Question-by-question or all-at-once view
- **API:** `POST /api/learner/assessments/:id/save-answer`
- **Service:** `learner-progress.ts`
- **Tables:** `assessment_answers`
- **Logic:** Upsert answer for (attemptId, questionId). Supports partial saves.

### Step 4: Submit Assessment
- **Actor:** Learner
- **Screen:** "Submit" button
- **API:** `POST /api/learner/assessments/:id/submit`
- **Service:** `learner-progress.ts`
- **Tables:** `assessment_attempts`, `assessment_answers`
- **Logic:**
  1. Auto-grade gradable question types (MCQ, true/false, fill-blank, matching, ordering)
  2. If any short-answer questions exist → status = `needs_review`
  3. Otherwise → calculate score, compare to `passingScore`, set status = `passed` or `failed`
  4. Update `completedAt`, `score`, `timeTaken`

### Step 5: Manual Review (if needed)
- **Actor:** Instructor
- **Screen:** `/instructor/assessments/:id/review/:attemptId`
- **API:** `PATCH /api/instructor/assessments/:attemptId/answers/:answerId/grade`
- **Service:** `instructor.ts`
- **Tables:** `assessment_answers`, `assessment_attempts`
- **Logic:** Instructor assigns points per answer, then finalizes. System recalculates total score.

### Step 6: Progress Update
- **Actor:** System
- **Trigger:** Attempt status changes to `passed`
- **Service:** `learner-progress.ts`
- **Tables:** `cms_unit_progress`
- **Logic:** Mark unit as completed. Check module completion. Check product completion.

### Step 7: Credential Check
- **Actor:** System
- **Trigger:** Product or module completion
- **Service:** `learner-progress.ts` → credential issuance logic
- **Tables:** `cms_badges`, `cms_certificates`, `user_badges`, `user_certificates`
- **Logic:** Evaluate eligibility rules → auto-issue if criteria met

## Sequence Diagram

```
Learner         Server               Database          Instructor
  │                │                    │                  │
  │ GET assessment │                    │                  │
  │ ──────────────►│ SELECT questions   │                  │
  │                │ ──────────────────►│                  │
  │ ◄──────────────│ (filtered by pool) │                  │
  │                │                    │                  │
  │ POST /start    │                    │                  │
  │ ──────────────►│ CHECK attempts     │                  │
  │                │ ──────────────────►│                  │
  │                │ INSERT attempt     │                  │
  │                │ ──────────────────►│                  │
  │ ◄──────────────│ attemptId          │                  │
  │                │                    │                  │
  │ POST /save     │                    │                  │
  │ ──────────────►│ UPSERT answer      │                  │
  │                │ ──────────────────►│                  │
  │                │                    │                  │
  │ POST /submit   │                    │                  │
  │ ──────────────►│ AUTO-GRADE         │                  │
  │                │ UPDATE attempt     │                  │
  │                │ ──────────────────►│                  │
  │                │                    │                  │
  │                │ (if needs_review)  │                  │
  │                │                    │  GET review queue │
  │                │◄─────────────────────────────────────│
  │                │                    │  PATCH grade      │
  │                │◄─────────────────────────────────────│
  │                │ UPDATE scores      │                  │
  │                │ ──────────────────►│                  │
  │                │                    │                  │
  │                │ CHECK credentials  │                  │
  │                │ ──────────────────►│                  │
  │                │ ISSUE badge/cert   │                  │
  │                │ ──────────────────►│                  │
```

## Question Pool Behavior

| Config | Behavior |
|--------|----------|
| `questionPoolSize` = null | All questions served, shuffled |
| `questionPoolSize` = N | N random questions per attempt via Fisher-Yates |
| `questionSnapshot` stored | Same questions on resume within same attempt |
| Different attempts | Different random subsets |
