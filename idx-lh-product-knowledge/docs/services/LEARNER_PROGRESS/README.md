# Service: LEARNER_PROGRESS

**File:** `server/modules/learner-progress.ts`
**Identity:** Learner assessment attempts, unit/path progress, credential issuance

## Controllers / Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/learner/units/:id/assessments` | Get assessments for a unit |
| GET | `/api/learner/assessments/:id` | Get assessment with questions (pool-filtered) |
| GET | `/api/learner/assessments/:id/attempts` | Get user's attempts |
| POST | `/api/learner/assessments/:id/start` | Start new attempt (creates question snapshot) |
| POST | `/api/learner/attempts/:id/save` | Save in-progress answers |
| POST | `/api/learner/attempts/:id/submit` | Submit attempt for grading |
| GET | `/api/learner/attempts/:id` | Get attempt detail |
| POST | `/api/learner/units/:unitId/progress` | Mark unit progress |
| GET | `/api/learner/paths/:pathId/progress` | Get path progress |
| POST | `/api/learner/scorm/:unitId/initialize` | Initialize SCORM session |
| POST | `/api/learner/scorm/:unitId/commit` | Commit SCORM runtime data |

## Assessment Attempt Lifecycle

```
1. POST /start
   ├── Check maxAttempts (only completed count)
   ├── Return existing in-progress if any
   ├── Create attempt record
   ├── Generate question snapshot (pool selection)
   └── Store snapshot on attempt

2. POST /save  (auto-save)
   └── Update answers JSON

3. POST /submit
   ├── Grade all answers
   ├── Calculate score/percentage
   ├── Determine pass/fail
   ├── Check credential issuance
   │   ├── Badge rules → issue badge
   │   └── Certification rules → issue cert
   ├── Award XP points
   └── Send notification email
```

## Dependencies

- **storage.ts** — getAssessmentWithQuestionsForLearner, createAssessmentAttempt, submitAssessmentAttempt
- **email-service.ts** — completion notifications
- **Tables:** `assessment_attempts`, `cms_unit_progress`, `cms_path_progress`, `issued_badges`, `issued_certifications`, `user_points`
