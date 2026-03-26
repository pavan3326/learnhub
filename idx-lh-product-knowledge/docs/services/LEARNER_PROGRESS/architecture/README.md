# LEARNER_PROGRESS — Architecture

## Module Identity
- **File:** `server/modules/learner-progress.ts`
- **Role:** Assessment attempts, unit/path progress, credential issuance trigger

## Assessment Attempt Lifecycle

```
1. POST /start
   ├── Check maxAttempts (only completed count)
   ├── Return existing in-progress if any
   ├── Create attempt record
   ├── Generate question snapshot (pool selection via Fisher-Yates shuffle)
   └── Store snapshot on attempt

2. POST /save  (auto-save)
   └── Update answers JSON

3. POST /submit
   ├── Grade all answers
   ├── Calculate score/percentage
   ├── Determine pass/fail
   ├── Check credential issuance (badge rules → cert rules)
   ├── Award XP points
   └── Send notification email
```

## Dependencies

| Dependency | Purpose |
|-----------|---------|
| `storage.ts` | Assessment queries, attempt CRUD |
| `email-service.ts` | Completion notifications |

## Database Tables
`assessment_attempts`, `cms_unit_progress`, `cms_path_progress`, `issued_badges`, `issued_certifications`, `user_points`
