# Journey J2: Content Authoring (CMS)

## Overview
A CMS user creates a product with modules, learning units, blocks, and assessments, then publishes the product for learner access.

## Steps

### Step 1: Create Product
- **Actor:** CMS Author
- **Screen:** `/cms/products` → "New Product"
- **API:** `POST /api/cms/products`
- **Service:** `cms-content.ts`
- **Tables:** `cms_products`
- **Result:** Draft product created with metadata (title, description, thumbnail, category)

### Step 2: Add Modules
- **Actor:** CMS Author
- **Screen:** `/cms/products/:id/modules` → "Add Module"
- **API:** `POST /api/cms/products/:id/modules`
- **Service:** `cms-content.ts`
- **Tables:** `cms_modules`, `cms_product_modules`
- **Result:** Module linked to product with display order

### Step 3: Add Learning Units to Module
- **Actor:** CMS Author
- **Screen:** `/cms/modules/:id/units` → "Add Unit"
- **API:** `POST /api/cms/modules/:id/units`
- **Service:** `cms-content.ts`
- **Tables:** `cms_learning_units`, `cms_module_units`
- **Result:** Learning unit linked to module with display order and unit type

### Step 4: Add Content Blocks
- **Actor:** CMS Author
- **Screen:** `/cms/units/:id/blocks`
- **API:** `POST /api/cms/units/:id/blocks`
- **Service:** `cms-content.ts`
- **Tables:** `cms_content_blocks`
- **Result:** Content blocks (text, video, image, SCORM, interactive) added with order

### Step 5: Create Assessment
- **Actor:** CMS Author
- **Screen:** `/cms/assessments` → "New Assessment"
- **API:** `POST /api/cms/assessments` → `POST /api/cms/assessments/:id/questions`
- **Service:** `cms-assessments.ts`
- **Tables:** `cms_assessments`, `cms_assessment_questions`
- **Result:** Assessment with questions (MCQ, true/false, fill-blank, matching, ordering, short-answer)

### Step 6: Attach Assessment to Unit
- **Actor:** CMS Author
- **Screen:** `/cms/units/:id` → Assessment section
- **API:** `PATCH /api/cms/units/:id` (set assessmentId)
- **Service:** `cms-content.ts`
- **Tables:** `cms_learning_units`
- **Result:** Unit's assessment field set

### Step 7: Configure Credentials (Optional)
- **Actor:** CMS Author
- **Screen:** `/cms/credentials`
- **API:** `POST /api/cms/badges` or `POST /api/cms/certificates`
- **Service:** `cms-credentials.ts`
- **Tables:** `cms_badges`, `cms_certificates`
- **Result:** Badge or certificate template created, linked to product/module completion criteria

### Step 8: Publish Product
- **Actor:** CMS Author
- **Screen:** `/cms/products/:id` → "Publish"
- **API:** `PATCH /api/cms/products/:id` (status → published)
- **Service:** `cms-content.ts`
- **Tables:** `cms_products`
- **Result:** Product visible to learners (pending enrollment)

## Sequence Diagram

```
CMS Author      Server            Database
  │                │                  │
  │ POST product   │                  │
  │ ──────────────►│ INSERT product   │
  │                │ ────────────────►│
  │                │                  │
  │ POST modules   │                  │
  │ ──────────────►│ INSERT module + link
  │                │ ────────────────►│
  │                │                  │
  │ POST units     │                  │
  │ ──────────────►│ INSERT unit + link│
  │                │ ────────────────►│
  │                │                  │
  │ POST blocks    │                  │
  │ ──────────────►│ INSERT blocks    │
  │                │ ────────────────►│
  │                │                  │
  │ POST assessment│                  │
  │ ──────────────►│ INSERT assessment│
  │                │ ────────────────►│
  │ POST questions │                  │
  │ ──────────────►│ INSERT questions │
  │                │ ────────────────►│
  │                │                  │
  │ PATCH publish  │                  │
  │ ──────────────►│ UPDATE status    │
  │                │ ────────────────►│
```

## Content Hierarchy

```
Product (cms_products)
 └── Module (cms_product_modules → cms_modules)
      └── Learning Unit (cms_module_units → cms_learning_units)
           ├── Content Blocks (cms_content_blocks)
           └── Assessment (cms_assessments → cms_assessment_questions)
```

## Reuse Model
- Modules can be shared across products via `cms_product_modules` link table
- Units can be shared across modules via `cms_module_units` link table
- Assessments are standalone entities linked by reference
