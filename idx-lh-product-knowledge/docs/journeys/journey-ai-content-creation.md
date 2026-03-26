# Journey J13: AI-Assisted Content Creation

## Overview

A CMS author leverages built-in AI capabilities to accelerate content creation: generating learning paths from a topic goal, clustering existing content into suggested paths, inferring prerequisite relationships between units, generating badge designs for paths, refining certificate templates via natural language, and auto-generating micro-learning tips. All AI features use OpenAI GPT-4o-mini and require the `OPENAI_API_KEY` environment variable.

## Consoles Involved

| Console | Role |
|---------|------|
| **CMS Console** | All steps |

## Prerequisites

- `OPENAI_API_KEY` environment variable configured (503 error if missing)
- User has system role `admin` or `author`
- Published units/products exist in the system for path generation

## Steps

### Step 1: Author Generates Learning Path from Goal

- **Actor:** CMS Author
- **Screen:** `/cms/paths` → "AI Generate Path" button
- **API:** `POST /api/cms/ai/generate-path`
- **Request Body:**
```json
{
  "goal": "Learn advanced portfolio rebalancing strategies for HNI clients",
  "maxDurationMins": 180,
  "difficultyRange": ["intermediate", "advanced"],
  "maxUnits": 8,
  "productIds": ["product_uuid_1", "product_uuid_2"],
  "unitIds": []
}
```
- **Service:** `cms-ai.ts` → `ai-path-service.ts` → `generatePathFromGoal()`
- **Business Logic:**
  1. Fetches available units from specified products (or all if empty)
  2. Sends unit metadata + goal to GPT-4o-mini
  3. AI returns suggested path structure with unit selection and ordering
  4. Response is a *suggestion* — not yet persisted to database
- **Response:**
```json
{
  "pathKey": "adv-portfolio-rebalancing",
  "title": "Advanced Portfolio Rebalancing Mastery",
  "description": "...",
  "objective": "Master HNI portfolio rebalancing...",
  "units": [
    { "unitId": "unit_uuid_1", "title": "Portfolio Theory Fundamentals", "position": 0 },
    { "unitId": "unit_uuid_2", "title": "Risk Assessment Models", "position": 1 }
  ],
  "estimatedDurationMins": 165,
  "skillsCovered": ["portfolio-analysis", "risk-management"],
  "topicsCovered": ["wealth-management"]
}
```
- **Result:** AI-suggested path displayed in preview panel for author review

### Step 2: Author Reviews & Accepts AI Path

- **Actor:** CMS Author
- **Screen:** Path preview modal with drag-reorder and toggles
- **API:** `POST /api/cms/ai/accept-path`
- **Request Body:**
```json
{
  "suggestion": {
    "pathKey": "adv-portfolio-rebalancing",
    "title": "Advanced Portfolio Rebalancing Mastery",
    "description": "...",
    "objective": "...",
    "units": [
      { "unitId": "unit_uuid_1", "title": "...", "position": 0 },
      { "unitId": "unit_uuid_2", "title": "...", "position": 1 }
    ],
    "skillsCovered": ["portfolio-analysis"],
    "topicsCovered": ["wealth-management"]
  },
  "generateBadge": true,
  "generateCert": true,
  "generateAssessment": true
}
```
- **Service:** `cms-ai.ts`
- **Business Logic (atomic):**
  1. Check for duplicate path key/title → 409 if exists
  2. INSERT `cms_learning_paths` with status `draft`
  3. INSERT `cms_learning_path_units` for each unit in order
  4. If `generateBadge`: call AI badge generation → INSERT `cms_badges` + `cms_badge_rules` (rule: `path_complete`)
  5. If `generateCert`: INSERT `cms_certifications` + `cms_certification_rules` (rule: `path_complete`)
  6. If `generateAssessment`: call AI assessment gen → INSERT `cms_assessments` + `cms_questions` + `cms_question_options` + link via `cms_assessment_questions` + `cms_path_assessments`
  7. Send notification to all active learners when path is published
- **Response:**
```json
{
  "path": { "pathId": "new_path_uuid", "title": "...", "status": "draft" },
  "badge": { "badgeId": "new_badge_uuid" },
  "certification": { "certId": "new_cert_uuid" },
  "assessment": { "assessmentId": "new_assessment_uuid", "questionsCreated": 10 }
}
```
- **Tables:** `cms_learning_paths`, `cms_learning_path_units`, `cms_badges`, `cms_badge_rules`, `cms_certifications`, `cms_certification_rules`, `cms_assessments`, `cms_questions`, `cms_question_options`, `cms_assessment_questions`, `cms_path_assessments`
- **Result:** Complete learning path with badge, certificate, and assessment created in one operation

### Step 3: Author Clusters Content into Paths

- **Actor:** CMS Author
- **Screen:** `/cms/paths` → "AI Cluster" button
- **API:** `POST /api/cms/ai/cluster-paths`
- **Request Body:**
```json
{
  "productIds": ["product_uuid_1"],
  "unitIds": []
}
```
- **Service:** `cms-ai.ts` → `ai-path-service.ts` → `clusterContentIntoPaths()`
- **Business Logic:**
  1. Fetches all units from specified products
  2. Sends unit titles, descriptions, skills, topics to GPT-4o-mini
  3. AI groups semantically related units into clusters
  4. Each cluster includes a suggested path title/description
- **Response:**
```json
{
  "clusters": [
    {
      "clusterTitle": "Client Onboarding Essentials",
      "clusterDescription": "Units covering the end-to-end client onboarding process",
      "units": ["unit_uuid_1", "unit_uuid_3", "unit_uuid_7"],
      "suggestedPath": {
        "title": "Client Onboarding Mastery Path",
        "description": "..."
      }
    }
  ]
}
```
- **Result:** Author reviews clusters, selects promising ones, and uses "Accept Path" to create them

### Step 4: Author Extends Existing Path

- **Actor:** CMS Author
- **Screen:** `/cms/paths/:id` → "AI Extend" button
- **API:** `POST /api/cms/ai/extend-path`
- **Request Body:**
```json
{
  "pathId": "existing_path_uuid"
}
```
- **Service:** `cms-ai.ts` → `ai-path-service.ts` → `extendExistingPath()`
- **Business Logic:**
  1. Reads existing path units
  2. Finds units NOT already in path but semantically related
  3. Returns suggestions with reasons for inclusion
- **Response:**
```json
{
  "suggestedUnits": [
    {
      "unitId": "unit_uuid_5",
      "title": "Advanced Risk Hedging Techniques",
      "reason": "Complements existing risk management units with advanced hedging strategies"
    }
  ]
}
```
- **Result:** Author manually adds selected suggestions to the path

### Step 5: Author Infers Prerequisites

- **Actor:** CMS Author
- **Screen:** `/cms/taxonomy` or unit editor → "AI Infer Prerequisites" button
- **API:** `POST /api/cms/ai/infer-prerequisites`
- **Request Body:**
```json
{
  "unitIds": ["unit_uuid_1", "unit_uuid_2", "unit_uuid_3", "unit_uuid_4"]
}
```
- **Service:** `cms-ai.ts` → `ai-path-service.ts` → `inferPrerequisites()`
- **Response:**
```json
{
  "suggestions": [
    {
      "unitId": "unit_uuid_3",
      "title": "Advanced Portfolio Theory",
      "suggestedPrerequisites": ["unit_uuid_1"]
    },
    {
      "unitId": "unit_uuid_4",
      "title": "Risk-Adjusted Returns",
      "suggestedPrerequisites": ["unit_uuid_1", "unit_uuid_2"]
    }
  ],
  "count": 2
}
```
- **Result:** Author reviews prerequisite suggestions before applying

### Step 6: Author Applies Prerequisites

- **Actor:** CMS Author
- **Screen:** Prerequisite review panel → "Apply Selected" button
- **API:** `POST /api/cms/ai/apply-prerequisites`
- **Request Body:**
```json
{
  "updates": [
    { "unitId": "unit_uuid_3", "prerequisiteUnitIds": ["unit_uuid_1"] },
    { "unitId": "unit_uuid_4", "prerequisiteUnitIds": ["unit_uuid_1", "unit_uuid_2"] }
  ]
}
```
- **Service:** `cms-ai.ts`
- **Tables:** `cms_learning_units` → updates `prerequisites` column
- **Response:** `{ "applied": 2 }`
- **Result:** Unit prerequisite chains established — learners must complete prerequisites before accessing dependent units

### Step 7: Author Generates Path Badge

- **Actor:** CMS Author
- **Screen:** `/cms/paths/:id` → "Generate Badge" button
- **API:** `POST /api/cms/ai/generate-path-badge`
- **Request Body:**
```json
{
  "pathId": "path_uuid"
}
```
- **Service:** `cms-ai.ts` → `ai-path-service.ts` → `generatePathBadge()`
- **Response:**
```json
{
  "badgeKey": "portfolio-mastery-badge",
  "title": "Portfolio Mastery",
  "description": "Awarded for completing the Advanced Portfolio Rebalancing path",
  "category": "learning_path",
  "tier": "gold",
  "track": "Wealth Management",
  "shape": "shield",
  "colors": ["#2563EB", "#F59E0B"],
  "points": 500,
  "rules": [
    { "ruleType": "path_complete", "ruleParams": { "pathId": "path_uuid" } }
  ]
}
```
- **Follow-up Save:** `POST /api/cms/ai/save-path-badge` → persists to `cms_badges` + `cms_badge_rules`
- **Result:** Badge with issuance rules ready for automatic award on path completion

### Step 8: Author Refines Certificate Template

- **Actor:** CMS Author
- **Screen:** `/cms/certifications/:id` → "AI Refine" button
- **API:** `POST /api/cms/ai/refine-certificate-template`
- **Request Body:**
```json
{
  "currentTemplateId": "cert_uuid",
  "currentConfig": {
    "primaryColor": "#1E40AF",
    "accentColor": "#6B7280",
    "fontFamily": "Georgia",
    "borderStyle": "ornamental",
    "customHeaderText": "Certificate of Completion",
    "showQrCode": true,
    "showExpiry": false,
    "showVerifyUrl": true
  },
  "instruction": "Make the accent color gold and use a more modern serif font"
}
```
- **Service:** `cms-ai.ts`
- **Business Logic:**
  - Sends current config + natural language instruction to GPT-4o-mini
  - AI returns only the changed properties
  - Validates response is valid JSON object
  - Strips markdown code fences if present in AI response
- **Response:**
```json
{
  "updatedConfig": {
    "accentColor": "#D4AF37",
    "fontFamily": "Playfair Display"
  }
}
```
- **Result:** Author previews changes and applies to certification template

## AI Feature Summary

| Feature | Endpoint | Input | Output |
|---------|----------|-------|--------|
| Path from Goal | `POST /ai/generate-path` | Goal text + constraints | Suggested path structure |
| Content Clustering | `POST /ai/cluster-paths` | Product/unit IDs | Grouped unit clusters |
| Path Extension | `POST /ai/extend-path` | Existing path ID | Suggested additional units |
| Prerequisite Inference | `POST /ai/infer-prerequisites` | Unit IDs | Prerequisite suggestions |
| Badge Generation | `POST /ai/generate-path-badge` | Path ID | Badge design + rules |
| Certificate Refinement | `POST /ai/refine-certificate-template` | Current config + instruction | Updated config properties |
| Tip Generation | `POST /tips/ai-generate` | Category + count | Micro-learning tips |
| Accept Path | `POST /ai/accept-path` | Suggestion + flags | Path + badge + cert + assessment |

## Sequence Diagram

```
CMS Author       Server             OpenAI GPT          Database
  │                │                   │                   │
  │ POST /ai/generate-path             │                   │
  │ ──────────────►│ Fetch units       │                   │
  │                │ ─────────────────────────────────────►│
  │                │ ◄─────────────────────────────────────│
  │                │ Call GPT-4o-mini   │                   │
  │                │ ─────────────────►│                   │
  │                │ ◄─────────────────│                   │
  │ ◄──────────────│ { suggestion }    │                   │
  │                │                   │                   │
  │ POST /ai/accept-path               │                   │
  │ ──────────────►│ INSERT path       │                   │
  │                │ ─────────────────────────────────────►│
  │                │ INSERT path_units │                   │
  │                │ ─────────────────────────────────────►│
  │                │ Call GPT (badge)   │                   │
  │                │ ─────────────────►│                   │
  │                │ INSERT badge+rules│                   │
  │                │ ─────────────────────────────────────►│
  │                │ INSERT cert+rules │                   │
  │                │ ─────────────────────────────────────►│
  │                │ Call GPT (assessment)                  │
  │                │ ─────────────────►│                   │
  │                │ INSERT assessment │                   │
  │                │ ─────────────────────────────────────►│
  │ ◄──────────────│ { path, badge, cert, assessment }     │
```

## Tables Involved

| Table | Purpose |
|-------|---------|
| `cms_learning_paths` | AI-generated path metadata |
| `cms_learning_path_units` | Ordered unit links within path |
| `cms_badges` | AI-designed badge definitions |
| `cms_badge_rules` | Auto-issuance rules (path_complete) |
| `cms_certifications` | Paired certification definitions |
| `cms_certification_rules` | Cert issuance rules |
| `cms_assessments` | AI-generated capstone assessments |
| `cms_questions` | AI-generated assessment questions |
| `cms_question_options` | MCQ answer options |
| `cms_assessment_questions` | Question-to-assessment linkage |
| `cms_path_assessments` | Assessment-to-path linkage |
| `cms_learning_units` | Updated with prerequisite references |
