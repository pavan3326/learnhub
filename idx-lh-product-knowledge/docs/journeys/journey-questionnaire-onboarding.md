# Journey J17: Questionnaire & Onboarding

## Overview

A CMS author designs multi-step questionnaires (onboarding surveys, enrollment forms) using the questionnaire builder, publishes them, and learners complete them during first login or product enrollment. Responses are stored and used to build learner profiles, personalize content recommendations, and feed admin analytics.

## Consoles Involved

| Console | Role |
|---------|------|
| **CMS Console** | Steps 1-6 (authoring) |
| **Learner Portal** | Steps 7-9 (completion) |

## Steps

### Step 1: Author Creates Questionnaire

- **Actor:** CMS Author
- **Screen:** `/cms/questionnaires` → "New Questionnaire" button
- **API:** `POST /api/cms/questionnaires`
- **Request Body:**
```json
{
  "questionnaireType": "onboarding",
  "productId": null,
  "title": "WealthForce Learner Onboarding",
  "description": "Help us understand your background and learning goals"
}
```
- **Service:** `questionnaires.ts`
- **Tables:** `cms_questionnaires`
- **Auth:** System role `admin` or `author`
- **Questionnaire Types:**
  - `onboarding` — Shown once on first login (no `productId`)
  - `enrollment` — Shown when enrolling in a specific product (requires `productId`)
  - `survey` — General-purpose feedback survey
- **Result:** Empty questionnaire created in `draft` status

### Step 2: Author Builds Questionnaire Structure

- **Actor:** CMS Author
- **Screen:** `/cms/questionnaires/:id` → step-by-step builder
- **API:** `PUT /api/cms/questionnaires/:id/structure`
- **Request Body:**
```json
{
  "steps": [
    {
      "title": "About You",
      "description": "Tell us about your professional background",
      "icon": "user",
      "questions": [
        {
          "questionText": "What is your current role?",
          "helpText": "Select the role that best describes your position",
          "questionType": "radio",
          "isRequired": true,
          "config": {},
          "options": [
            { "label": "Relationship Manager", "value": "rm", "description": "Client-facing advisory role" },
            { "label": "Portfolio Manager", "value": "pm", "description": "Investment management role" },
            { "label": "Risk Analyst", "value": "ra", "description": "Risk assessment and compliance" },
            { "label": "Operations", "value": "ops", "description": "Back-office operations" }
          ]
        },
        {
          "questionText": "Years of experience in financial services",
          "questionType": "select",
          "isRequired": true,
          "options": [
            { "label": "0-2 years", "value": "junior" },
            { "label": "3-5 years", "value": "mid" },
            { "label": "6-10 years", "value": "senior" },
            { "label": "10+ years", "value": "expert" }
          ]
        }
      ]
    },
    {
      "title": "Learning Goals",
      "description": "What would you like to achieve?",
      "icon": "target",
      "questions": [
        {
          "questionText": "Which areas interest you most?",
          "questionType": "checkbox",
          "isRequired": true,
          "options": [
            { "label": "Wealth Management", "value": "wealth" },
            { "label": "Banking & Lending", "value": "banking" },
            { "label": "Capital Markets", "value": "markets" },
            { "label": "Regulatory Compliance", "value": "compliance" }
          ]
        },
        {
          "questionText": "Describe your primary learning objective",
          "questionType": "text",
          "isRequired": false,
          "options": []
        },
        {
          "questionText": "How would you rate your current knowledge?",
          "questionType": "rating",
          "isRequired": true,
          "config": { "maxRating": 5 },
          "options": []
        }
      ]
    }
  ]
}
```
- **Service:** `questionnaires.ts`
- **Tables:** `cms_questionnaire_steps`, `cms_questionnaire_questions`, `cms_questionnaire_options`
- **Business Logic:**
  - Deletes ALL existing steps/questions/options (cascade)
  - Recreates entire structure from scratch
  - Preserves `updatedAt` and `updatedBy`
  - Auto-assigns `orderIndex` based on array position
- **Question Types:** `text`, `radio`, `checkbox`, `select`, `rating`, `date`
- **Response:** `{ "success": true, "stepCount": 2 }`
- **Result:** Multi-step questionnaire with questions and options fully configured

### Step 3: Author Previews Questionnaire

- **Actor:** CMS Author
- **Screen:** `/cms/questionnaires/:id` → preview mode
- **API:** `GET /api/cms/questionnaires/:id`
- **Service:** `questionnaires.ts`
- **Response:** Full nested structure: questionnaire → steps[] → questions[] → options[]
- **Result:** Author sees the learner-facing view of the questionnaire wizard

### Step 4: Author Updates Questionnaire Metadata

- **Actor:** CMS Author
- **Screen:** `/cms/questionnaires/:id` → settings panel
- **API:** `PATCH /api/cms/questionnaires/:id`
- **Request Body:**
```json
{
  "title": "Updated Title",
  "description": "Updated description"
}
```
- **Service:** `questionnaires.ts`
- **Tables:** `cms_questionnaires`
- **Result:** Title/description updated without affecting structure

### Step 5: Author Publishes Questionnaire

- **Actor:** CMS Author
- **Screen:** `/cms/questionnaires/:id` → "Publish" button
- **API:** `PATCH /api/cms/questionnaires/:id`
- **Request Body:**
```json
{
  "status": "published"
}
```
- **Service:** `questionnaires.ts`
- **Tables:** `cms_questionnaires`
- **Business Logic:** Sets `publishedAt = now()` when status changes to `published`
- **Audit:** Logged
- **Result:** Questionnaire active and shown to learners on next qualifying trigger

### Step 6: Author Deletes Questionnaire

- **Actor:** CMS Author
- **Screen:** `/cms/questionnaires` → delete action
- **API:** `DELETE /api/cms/questionnaires/:id`
- **Service:** `questionnaires.ts`
- **Tables:** `cms_questionnaires` (cascades to steps, questions, options)
- **Result:** Questionnaire and all structure removed

---

### Step 7: Learner Encounters Onboarding Questionnaire

- **Actor:** Learner (first login)
- **Screen:** Onboarding wizard modal after first authentication
- **API:** `GET /api/questionnaire/onboarding`
- **Service:** `questionnaires.ts`
- **Tables:** `cms_questionnaires`, `questionnaire_responses`, `learner_profiles`
- **Business Logic:**
  1. Finds first published onboarding questionnaire (ordered by `publishedAt`)
  2. Checks if user already completed → returns `null` if so (skip)
  3. Auto-heals: if `questionnaire_responses.completedAt` exists but `learner_profiles.completedAt` is null → updates profile
  4. Returns full structure (steps + questions + options) + existing partial answers
- **Result:** Onboarding wizard displayed with step-by-step progression

### Step 8: Learner Encounters Enrollment Questionnaire

- **Actor:** Learner (enrolling in a product)
- **Screen:** Pre-enrollment survey modal
- **API:** `GET /api/questionnaire/enrollment/:productId`
- **Service:** `questionnaires.ts`
- **Tables:** `cms_questionnaires`, `questionnaire_responses`
- **Business Logic:** Same as onboarding but filters for type `enrollment` and matching `productId`
- **Result:** Product-specific questionnaire shown before or during enrollment

### Step 9: Learner Submits Responses

- **Actor:** Learner
- **Screen:** Questionnaire wizard → "Submit" on final step
- **API:** `POST /api/questionnaire/:id/respond`
- **Request Body:**
```json
{
  "answers": {
    "question_uuid_1": "rm",
    "question_uuid_2": "senior",
    "question_uuid_3": ["wealth", "compliance"],
    "question_uuid_4": "I want to master portfolio construction for HNI clients",
    "question_uuid_5": 4
  },
  "productId": null
}
```
- **Service:** `questionnaires.ts`
- **Tables:** `questionnaire_responses`, `learner_profiles`
- **Business Logic:**
  1. Upsert response (update if exists, create if new)
  2. Set `completedAt = now()`
  3. If onboarding type: create/update `learner_profiles` entry with same `completedAt`
  4. Map answers with `_profileField` metadata to profile fields (backward compatibility)
  5. Log activity event: `complete_questionnaire`
- **Response:**
```json
{
  "responseId": "response_uuid",
  "questionnaireId": "questionnaire_uuid",
  "userId": "user_uuid",
  "productId": null,
  "answers": { "...": "..." },
  "completedAt": "2025-06-15T10:30:00Z",
  "createdAt": "2025-06-15T10:28:00Z"
}
```
- **Result:** Responses stored; learner profile enriched; onboarding complete

## Questionnaire Data Model

```
cms_questionnaires (1)
  ├── cms_questionnaire_steps (N)
  │     ├── cms_questionnaire_questions (N)
  │     │     └── cms_questionnaire_options (N)  ← for radio/checkbox/select
  │     └── ...
  └── questionnaire_responses (N per user)
        └── answers: { questionId → value }
```

## Sequence Diagram

```
CMS Author       Server              Database         Learner
  │                 │                   │                │
  │ POST /questionnaires               │                │
  │ ───────────────►│ INSERT qnr       │                │
  │                 │ ─────────────────►│                │
  │                 │                   │                │
  │ PUT /structure  │                   │                │
  │ ───────────────►│ DELETE old steps │                │
  │                 │ ─────────────────►│                │
  │                 │ INSERT steps+q+o │                │
  │                 │ ─────────────────►│                │
  │                 │                   │                │
  │ PATCH /status=published             │                │
  │ ───────────────►│ UPDATE status    │                │
  │                 │ ─────────────────►│                │
  │                 │                   │                │
  │                 │                   │    (First Login)│
  │                 │                   │◄───────────────│
  │                 │ GET /questionnaire/onboarding     │
  │                 │◄──────────────────────────────────│
  │                 │ SELECT published   │               │
  │                 │ ─────────────────►│                │
  │                 │──────────────────────────────────►│
  │                 │                   │                │
  │                 │                   │ POST /respond  │
  │                 │◄──────────────────────────────────│
  │                 │ UPSERT response  │                │
  │                 │ ─────────────────►│                │
  │                 │ UPDATE profile   │                │
  │                 │ ─────────────────►│                │
```

## Tables Involved

| Table | Purpose |
|-------|---------|
| `cms_questionnaires` | Questionnaire metadata and status |
| `cms_questionnaire_steps` | Wizard steps within questionnaire |
| `cms_questionnaire_questions` | Questions within each step |
| `cms_questionnaire_options` | Options for radio/checkbox/select questions |
| `questionnaire_responses` | User answers (JSON blob per submission) |
| `learner_profiles` | Enriched learner profile from onboarding |
| `activity_events` | Completion event logged |
