# Journey J5: SCORM Playback

## Overview
A learner opens a SCORM-type learning unit, the SCORM player initializes in an iframe, tracks progress via SCORM runtime API, and completion feeds back into LearnHub progress.

## Steps

### Step 1: CMS Author Uploads SCORM Package
- **Actor:** CMS Author
- **Screen:** `/cms/media` → upload ZIP
- **API:** `POST /api/cms/assets` → `POST /api/cms/scorm/process/:assetId`
- **Service:** `cms-media.ts`, `scorm.ts`
- **Tables:** `cms_assets`, `scorm_packages`
- **Result:** ZIP extracted, imsmanifest.xml parsed, package registered

### Step 2: Author Links SCORM to Learning Unit
- **Actor:** CMS Author
- **Screen:** `/cms/units/:id` → set content type = SCORM, select package
- **API:** `PATCH /api/cms/units/:id`
- **Service:** `cms-content.ts`
- **Tables:** `cms_learning_units`
- **Result:** Unit configured with SCORM package reference

### Step 3: Learner Opens Unit
- **Actor:** Learner
- **Screen:** `/learn/unit/:unitId`
- **API:** `GET /api/learner/products/:productId` (unit details)
- **Service:** `learner-core.ts`
- **Result:** SCORM player iframe loaded

### Step 4: SCORM Initialize
- **Actor:** SCORM Player (in iframe)
- **API:** `POST /api/learner/scorm/:unitId/initialize`
- **Service:** `scorm.ts`
- **Tables:** `scorm_runtime_data`
- **Result:** Session started, previous runtime data restored if resuming

### Step 5: SCORM Commit (during playback)
- **Actor:** SCORM Player
- **API:** `POST /api/learner/scorm/:unitId/commit`
- **Service:** `scorm.ts`
- **Tables:** `scorm_runtime_data`
- **Result:** Progress data saved (cmi.core.lesson_location, cmi.suspend_data)

### Step 6: SCORM Finish
- **Actor:** SCORM Player
- **API:** `POST /api/learner/scorm/:unitId/finish`
- **Service:** `scorm.ts`
- **Tables:** `scorm_runtime_data`, `cms_unit_progress`
- **Result:** SCORM lesson_status mapped to LearnHub completion. Unit progress updated.

## Sequence Diagram

```
Learner         SCORM iframe      Server              Database
  │                │                │                    │
  │ Open unit      │                │                    │
  │ ──────────────►│                │                    │
  │                │ Initialize     │                    │
  │                │ ──────────────►│ UPSERT runtime     │
  │                │                │ ──────────────────►│
  │                │ ◄──────────────│ restore data       │
  │                │                │                    │
  │                │ (learner interacts with SCORM)      │
  │                │ Commit         │                    │
  │                │ ──────────────►│ UPDATE runtime     │
  │                │                │ ──────────────────►│
  │                │                │                    │
  │                │ Finish         │                    │
  │                │ ──────────────►│ UPDATE runtime     │
  │                │                │ ──────────────────►│
  │                │                │ UPDATE unit_progress│
  │                │                │ ──────────────────►│
  │ ◄──────────────│ (iframe closes)│                    │
```

## SCORM → LearnHub Status Mapping

| SCORM lesson_status | LearnHub unit progress |
|---------------------|----------------------|
| completed | completed |
| passed | completed |
| failed | in_progress (can retry) |
| incomplete | in_progress |
| not attempted | not_started |
