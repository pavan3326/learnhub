# Journey J10: Learning Path Enrollment & Completion

## Overview
A learner subscribes to a curated learning path, progresses through ordered units, completes path assessments, and earns path-level credentials.

## Steps

### Step 1: CMS Author Creates Learning Path
- **Actor:** CMS Author
- **Screen:** `/cms/paths`
- **API:** `POST /api/cms/paths` → `POST /api/cms/paths/:id/units` (for each unit)
- **Service:** `cms-paths.ts`
- **Tables:** `cms_learning_paths`, `cms_learning_path_units`
- **Result:** Published path with ordered units

### Step 2: Learner Discovers Path
- **Actor:** Learner
- **Screen:** `/learn/paths` or `/learn/catalog`
- **API:** `GET /api/learner/paths` (or catalog listing)
- **Service:** `learner-core.ts`
- **Tables:** `cms_learning_paths`
- **Result:** Path card with title, description, unit count, estimated duration

### Step 3: Learner Subscribes to Path
- **Actor:** Learner
- **Screen:** `/learn/paths/:id` → "Subscribe"
- **API:** `POST /api/learner/path-subscriptions`
- **Service:** `learner-engagement.ts`
- **Tables:** `path_subscriptions`
- **Result:** Path appears in learner's "My Paths" dashboard

### Step 4: Learner Progresses Through Units
- **Actor:** Learner
- **Screen:** `/learn/paths/:id` → unit list → `/learn/unit/:unitId`
- **API:** Various learner progress endpoints
- **Service:** `learner-progress.ts`
- **Tables:** `cms_unit_progress`
- **Result:** Units completed sequentially (or as per path order)

### Step 5: Path Assessment (if configured)
- **Actor:** Learner
- **Screen:** Path assessment screen
- **API:** Assessment lifecycle (see Journey J3)
- **Service:** `learner-progress.ts`
- **Tables:** `cms_path_assessments`, `assessment_attempts`
- **Result:** Capstone assessment completed

### Step 6: Path Completion & Credential
- **Actor:** System
- **Trigger:** All path units complete + path assessment passed (if required)
- **Service:** `learner-progress.ts`
- **Tables:** `user_badges`, `user_certificates`, `notifications`
- **Result:** Path badge and/or certificate issued

## Sequence Diagram

```
Learner         Server              Database
  │                │                   │
  │ POST subscribe │                   │
  │ ──────────────►│ INSERT subscription
  │                │ ─────────────────►│
  │                │                   │
  │ (complete units one by one)        │
  │ POST /progress │                   │
  │ ──────────────►│ UPDATE unit progress
  │                │ ─────────────────►│
  │                │                   │
  │ (complete path assessment)         │
  │ POST /submit   │                   │
  │ ──────────────►│ GRADE attempt     │
  │                │ ─────────────────►│
  │                │                   │
  │                │ CHECK path complete│
  │                │ ─────────────────►│ (all units + assessment?)
  │                │                   │
  │                │ ISSUE credentials │
  │                │ ─────────────────►│
  │ ◄──────────────│ { badge, cert }  │
```
