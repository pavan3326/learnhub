# LearnHub — Cross-Service Integration Map

> Documents all inter-module call chains, shared orchestration functions, and event-driven cascades.

---

## Integration Flow Summary

| # | Flow | Source → Target | Trigger |
|---|------|----------------|---------|
| IF-1 | Assessment Completion → Credentials → Notifications | learner-progress → storage → helpers → email | Learner submits assessment |
| IF-2 | Unit Completion → Module/Product Cascade → Credentials | learner-progress / scorm → helpers → storage → notifications | Learner completes unit / SCORM |
| IF-3 | Product Enrollment → Notification + Email | learner-core → storage → helpers → email | Learner enrolls in product |
| IF-4 | Content Edit → Duration Cascade | cms-content → helpers → storage | Author updates block/unit/module |
| IF-5 | XP / Points Award | learner-progress / scorm / helpers → storage | Learning milestone achieved |
| IF-6 | Multi-Channel Notification Delivery | Many modules → helpers → storage → email | Various triggers |
| IF-7 | Audit Logging | All modules → audit.ts → storage | Every state-changing operation |
| IF-8 | Credential Backfill (Admin) | admin → storage → notifications | Admin runs backfill |
| IF-9 | Dashboard Aggregation | learner-core → storage (parallel) | Learner opens dashboard |

---

## IF-1: Assessment Completion → Credential Issuance → Notifications

### Call Chain
```
learner-progress.ts  POST /api/learner/attempts/:attemptId/submit
    │
    ├─→ storage.submitAssessmentAttempt()          — score answers
    ├─→ storage.checkAndIssueCredentials()         — badge/cert eligibility
    │       ├─→ storage.issueBadge()
    │       └─→ storage.issueCertification()
    ├─→ awardXP(userId, "assessment_pass", 25)     — gamification
    ├─→ createNotificationWithEmail()              — badge earned notification
    │       └─→ emailService.generateCredentialEmail()
    └─→ logActivity("assessment_submit")           — audit trail
```

### Modules Involved
| Module | Role |
|--------|------|
| `learner-progress.ts` | Orchestrator — handles attempt submission |
| `storage.ts` | Data layer — scoring, credential checks, issuance |
| `helpers.ts` | `awardXP()`, `createNotificationWithEmail()` |
| `email-service.ts` | Email template generation |
| `audit.ts` | Activity event logging |

### Business Context
When a learner submits an assessment and passes:
1. System scores all answers (supports 6 question types)
2. Checks badge rules (e.g., "assessment_pass" trigger type)
3. Checks certification rules
4. Issues earned credentials
5. Awards 25 XP
6. Creates in-app notification + sends email
7. Logs activity event

---

## IF-2: Unit Completion → Module/Product Cascade → Credentials

### Call Chain
```
learner-progress.ts  POST /api/learner/unit-progress/:unitId  (status: "completed")
    │
    ├─→ storage.upsertCMSUnitProgress()
    ├─→ helpers.checkAndUpdateModuleProductCompletion(userId, unitId)
    │       ├─→ Query cmsModuleUnits → find parent modules
    │       ├─→ Query cmsProductModules → find parent products
    │       ├─→ Count completed units per product
    │       ├─→ If all units done:
    │       │       ├─→ storage.updateCMSProductEnrollment(status: "completed")
    │       │       ├─→ storage.checkAndIssueCredentials("product_complete")
    │       │       └─→ awardXP("product_complete", 50)
    │       └─→ createNotificationWithEmail() — product complete
    │
    ├─→ storage.updatePathProgressFromUnitCompletion(userId, unitId)
    │       ├─→ If all path units done:
    │       │       ├─→ storage.checkAndIssueCredentials("path_complete")
    │       │       └─→ awardXP("path_complete", 75)
    │       └─→ createNotificationWithEmail() — path complete
    │
    ├─→ awardXP("unit_complete", 10)
    └─→ logActivity("unit_complete")
```

### Also Triggered By
- **SCORM module** (`scorm.ts`) — when SCORM package reports `cmi.core.lesson_status = completed`, calls same `checkAndUpdateModuleProductCompletion()` cascade

### XP Award Cascade
| Event | XP | Cumulative Example |
|-------|----|--------------------|
| Unit complete | 10 | 10 |
| Product complete (all units) | 50 | 60 |
| Path complete (all path units) | 75 | 135 |

### Key Helper Functions
- `checkAndUpdateModuleProductCompletion()` — [helpers.ts] line ~150
- `updatePathProgressFromUnitCompletion()` — storage.ts
- `awardXP()` — [helpers.ts] line ~117

---

## IF-3: Product Enrollment → Notification + Email

### Call Chain
```
learner-core.ts  POST /api/learner/product-enrollments
    │
    ├─→ storage.enrollUserInProduct(userId, productId)
    ├─→ storage.getCMSProduct(productId)  — get title for notification
    ├─→ createNotificationWithEmail()
    │       └─→ emailService.generateEnrollmentEmail(user, productTitle)
    │           └─→ storage.createEmailNotification()
    └─→ logActivity("enroll_product")
```

### Business Context
Self-service enrollment. Creates enrollment record (status: "not_started"), fetches product title for personalized notification, generates enrollment email from template, queues it if user has email notifications enabled.

---

## IF-4: Content Edit → Duration Cascade

### Call Chain
```
cms-content.ts  PUT /api/cms/units/:id  (or add/edit block)
    │
    ├─→ helpers.recomputeUnitAndCascade(unitId)
    │       ├─→ storage.getCMSUnitBlocks(unitId)        — block durations
    │       ├─→ storage.getUnitAssessments(unitId)       — assessment durations
    │       ├─→ duration-engine.ts: computeUnitDuration()
    │       ├─→ storage.updateCMSLearningUnit()          — save unit duration
    │       │
    │       └─→ storage.getUnitUsedInModules(unitId)     — reverse lookup
    │           └─→ For each module:
    │               ├─→ storage.getModuleUnits(moduleId)
    │               ├─→ computeModuleDuration()
    │               ├─→ storage.updateCMSModule()
    │               │
    │               └─→ helpers.cascadeModuleToProducts(moduleId)
    │                   └─→ For each product:
    │                       ├─→ storage.getProductModules()
    │                       ├─→ computeProductDuration()
    │                       └─→ storage.updateCMSProduct()
    │
    └─→ logAudit("update_unit")
```

### Triggers
| Endpoint | Action |
|----------|--------|
| `PUT /api/cms/units/:id` | Update unit metadata |
| `POST /api/cms/units/:unitId/blocks` | Add content block |
| `PUT /api/cms/blocks/:id` | Update block |
| `PUT /api/cms/modules/:id` | Update module |

### Key Helper Functions
- `recomputeUnitAndCascade()` — [helpers.ts] line ~20
- `cascadeModuleToProducts()` — [helpers.ts] line ~65
- `computeUnitDuration()` / `computeModuleDuration()` / `computeProductDuration()` — [duration-engine.ts]

---

## IF-5: XP / Points Award System

### Call Chain
```
awardXP(userId, action, storageRef)
    │
    ├─→ storage.getUserPoints(userId)         — fetch current
    ├─→ newTotal = currentPoints + XP_POINTS[action]
    ├─→ newLevel = Math.floor(newTotal / 100) + 1
    └─→ storage.updateUserPoints(userId, { totalPoints, level, lastActivityDate })
```

### XP Point Values
| Action | XP |
|--------|----|
| `unit_complete` | 10 |
| `assessment_pass` | 25 |
| `product_complete` | 50 |
| `path_complete` | 75 |

### Calling Modules
| Module | When |
|--------|------|
| `learner-progress.ts` | Assessment pass, unit complete, path complete |
| `scorm.ts` | SCORM lesson complete |
| `helpers.ts` | Product complete (from cascade) |

### Level Formula
Level = `Math.floor(totalPoints / 100) + 1` — 100 points per level.

---

## IF-6: Multi-Channel Notification Delivery

### Call Chain
```
createNotificationWithEmail(options)
    │
    ├─→ db.insert(notifications)              — ALWAYS create in-app
    ├─→ Check user email notification preferences
    │       └─→ getPlatformSettings(`user.${userId}.notification.email`)
    │
    └─→ If enabled AND emailTemplate provided:
        ├─→ storage.getUser(userId)            — fetch email address
        ├─→ storage.createEmailNotification()  — queue email
        └─→ Email sent by async worker
```

### Calling Modules
| Module | Trigger |
|--------|---------|
| `admin.ts` | User creation (welcome), badge/cert backfill |
| `learner-core.ts` | Product enrollment |
| `learner-progress.ts` | Assessment pass + credentials, unit/product/path completion |
| `cms-content.ts` | Content status changes |
| `cms-paths.ts` | Path status changes |

### Notification Types
| Type | Template | Trigger |
|------|----------|---------|
| `enrollment` | Enrollment email | Product enroll |
| `achievement` | Credential email | Badge/cert issued |
| `completion` | Completion email | Product/path completion |
| `announcement` | — | System broadcast |
| `deadline` | — | Upcoming deadlines |
| `reminder` | — | Activity reminders |
| `new_content` | — | New content published |

---

## IF-7: Audit Logging (Cross-Module)

### Call Chain
```
logAudit({ req, userId, action, entityType, entityId, entityName, severity?, details? })
    └─→ db.insert(auditLogs)   — immutable record

logActivity({ userId, eventType, entityType, metadata })
    └─→ db.insert(activityEvents)   — analytics event
```

### Modules That Log
| Module | Uses logAudit | Uses logActivity |
|--------|:---:|:---:|
| auth | ✅ | |
| admin | ✅ | ✅ |
| cms-content | ✅ | |
| cms-assessments | ✅ | |
| cms-credentials | ✅ | |
| cms-workflow | ✅ | |
| learner-core | | ✅ |
| learner-progress | | ✅ |

### Severity Levels
- `info` — standard operations
- `warning` — unusual but valid actions
- `critical` — security/compliance events

---

## IF-8: Credential Backfill (Admin Tool)

### Call Chain
```
admin.ts  POST /api/admin/credentials/backfill?dryRun=true
    │
    ├─→ Load all published badges + cert definitions with rules
    ├─→ For each active user:
    │       ├─→ Load completed units, passed assessments, completed paths
    │       ├─→ For each badge rule → check eligibility → storage.issueBadge()
    │       └─→ For each cert rule → check eligibility → storage.issueCertification()
    │
    ├─→ createNotificationWithEmail() for each issued credential
    └─→ Return summary: { badgesIssued, certsIssued, errors }
```

### Business Context
Admin tool for retroactive credential issuance. Supports `?dryRun=true` to preview results without issuing.

---

## IF-9: Dashboard Aggregation

### Call Chain
```
learner-core.ts  GET /api/learner/dashboard-summary
    │
    ├─→ [parallel] storage.getUserProductsWithProgress(userId)
    ├─→ [parallel] storage.getUser(userId)
    ├─→ [parallel] storage.getUserPoints(userId)
    │
    ├─→ Enrich with thumbnails: storage.getCMSAssetsByIds()
    └─→ Return aggregated data (Cache-Control: 30s)
```

### Data Sources
| Query | Returns |
|-------|---------|
| `getUserProductsWithProgress()` | Enrollments with progress %, status |
| `getUser()` | Profile: name, email, role, avatar |
| `getUserPoints()` | Points, level, streak, course/badge counts |
| `getCMSAssetsByIds()` | Thumbnail URLs for product cards |

---

## Shared Storage Methods (Cross-Module)

| Method | Called By | Purpose |
|--------|-----------|---------|
| `checkAndIssueCredentials()` | learner-progress, scorm, admin | Core credential eligibility engine |
| `updatePathProgressFromUnitCompletion()` | learner-progress | Path completion cascade |
| `getCMSProduct()` | learner-core, learner-progress, cms-content, studio | Product lookup |
| `getCMSAssessment()` | learner-progress, cms-assessments | Assessment lookup |
| `getUserPoints()` / `updateUserPoints()` | helpers, learner-core | XP system |
| `getUser()` / `updateUser()` | admin, auth, learner-core, helpers | User profile |
| `getCMSProductEnrollments()` | learner-core, helpers | Enrollment list |
| `getUnitAssessments()` | learner-progress, cms-content | Unit assessments |
| `getModuleUnits()` / `getProductModules()` | helpers, cms-content | Hierarchy traversal |
| `getUnitUsedInModules()` | helpers | Reverse lookup for cascade |

## Helper Functions (Cross-Module Orchestration)

| Function | Location | Called By | Purpose |
|----------|----------|-----------|---------|
| `checkAndUpdateModuleProductCompletion()` | helpers.ts ~L150 | learner-progress, scorm | Cascade unit→module→product completion |
| `recomputeUnitAndCascade()` | helpers.ts ~L20 | cms-content | Cascade duration unit→module→product |
| `cascadeModuleToProducts()` | helpers.ts ~L65 | cms-content | Propagate module duration to products |
| `awardXP()` | helpers.ts ~L117 | learner-progress, scorm, helpers | Points & level calculation |
| `createNotificationWithEmail()` | helpers.ts ~L165 | admin, learner-core, learner-progress | Multi-channel notification delivery |
| `requireAuth()` | helpers.ts | All modules | Authentication middleware |
