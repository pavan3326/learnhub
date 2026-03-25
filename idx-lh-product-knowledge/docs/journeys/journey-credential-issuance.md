# Journey J4: Credential Issuance

## Overview
When a learner completes a product or module, the system evaluates badge and certificate eligibility rules and auto-issues credentials.

## Steps

### Step 1: CMS Author Defines Badge
- **Actor:** CMS Author
- **Screen:** `/cms/credentials` → "New Badge"
- **API:** `POST /api/cms/badges`
- **Service:** `cms-credentials.ts`
- **Tables:** `cms_badges`
- **Fields:** name, description, imageUrl, criteria (JSON), productId/moduleId, isActive

### Step 2: CMS Author Defines Certificate
- **Actor:** CMS Author
- **Screen:** `/cms/credentials` → "New Certificate"
- **API:** `POST /api/cms/certificates`
- **Service:** `cms-credentials.ts`
- **Tables:** `cms_certificates`
- **Fields:** name, description, templateHtml, productId, isActive

### Step 3: Learner Completes Product/Module
- **Actor:** Learner (implicit via assessment pass or unit completion)
- **Trigger:** `POST /api/learner/assessments/:id/submit` → status = passed
- **Service:** `learner-progress.ts`
- **Tables:** `cms_unit_progress`
- **Logic:**
  1. Mark unit complete
  2. Check: are all units in module complete? → mark module complete
  3. Check: are all modules in product complete? → mark product complete

### Step 4: Badge Eligibility Check
- **Actor:** System
- **Trigger:** Module or product completion event
- **Service:** `learner-progress.ts`
- **Tables:** `cms_badges`, `user_badges`
- **Logic:**
  1. Query badges linked to the completed product/module
  2. Evaluate criteria (e.g., all assessments passed, minimum score)
  3. Check if badge already issued to this user
  4. If eligible and not yet issued → proceed to issuance

### Step 5: Badge Issuance
- **Actor:** System
- **API:** Internal call
- **Service:** `learner-progress.ts`
- **Tables:** `user_badges`, `notifications`, `user_points`
- **Logic:**
  1. Insert `user_badges` record with `issuedAt`
  2. Award gamification points
  3. Create notification: "You earned the {badge.name} badge!"

### Step 6: Certificate Eligibility Check
- **Actor:** System
- **Trigger:** Product completion event
- **Service:** `learner-progress.ts`
- **Tables:** `cms_certificates`, `user_certificates`
- **Logic:**
  1. Query certificates linked to the completed product
  2. Check if cert already issued
  3. If eligible → proceed

### Step 7: Certificate Issuance
- **Actor:** System
- **API:** Internal call
- **Service:** `learner-progress.ts`
- **Tables:** `user_certificates`, `notifications`
- **Logic:**
  1. Insert `user_certificates` with `issuedAt`, `certificateNumber` (unique)
  2. Create notification: "You earned the {certificate.name} certificate!"
  3. Certificate available at `/learn/certificates/:id` (rendered from `templateHtml`)

## Sequence Diagram

```
Learner        Server                Database
  │               │                    │
  │ Submit assess │                    │
  │ ─────────────►│ Grade → passed     │
  │               │ UPDATE unit_progress
  │               │ ──────────────────►│
  │               │                    │
  │               │ CHECK module done? │
  │               │ ──────────────────►│ (all units complete?)
  │               │ ◄─────────────────│ yes
  │               │                    │
  │               │ CHECK product done?│
  │               │ ──────────────────►│ (all modules complete?)
  │               │ ◄─────────────────│ yes
  │               │                    │
  │               │ SELECT badges      │
  │               │ ──────────────────►│
  │               │ CHECK eligibility  │
  │               │ INSERT user_badges │
  │               │ ──────────────────►│
  │               │ INSERT notification│
  │               │ ──────────────────►│
  │               │                    │
  │               │ SELECT certificates│
  │               │ ──────────────────►│
  │               │ INSERT user_certs  │
  │               │ ──────────────────►│
  │               │ INSERT notification│
  │               │ ──────────────────►│
  │               │                    │
  │ ◄─────────────│ { passed, badges, certs }
```

## Credential Visibility

| Credential | Learner View | Admin View |
|-----------|-------------|------------|
| Badge | `/learn/achievements` — badge gallery | `/admin/users/:id` — user badges |
| Certificate | `/learn/certificates/:id` — printable | `/admin/users/:id` — user certificates |
