# Journey J12: CMS Media & Taxonomy Management

## Overview

A CMS author manages the platform's shared asset library (images, videos, documents, audio) organized in folders, and maintains the taxonomy system (skills, topics, personas) used to classify and tag learning content. This journey also covers the knowledge base (FAQs, glossary, tips) that enriches the learner experience.

## Consoles Involved

| Console | Role |
|---------|------|
| **CMS Console** | All steps |

## Steps

### Step 1: Author Opens Media Library

- **Actor:** CMS Author
- **Screen:** `/cms/media`
- **API:** `GET /api/cms/assets`
- **Query Params:** `category=image`, `folderId=root`, `showRootOnly=true`
- **Service:** `cms-media.ts`
- **Tables:** `cms_assets`, `cms_asset_folders`
- **Auth:** CMS permission `manage_assets` OR system role `admin|bu_admin|author`
- **Result:** Grid/list view of all assets with thumbnails, file type icons, sizes, upload dates

### Step 2: Author Creates Asset Folders

- **Actor:** CMS Author
- **Screen:** `/cms/media` → folder tree panel
- **API:** `POST /api/cms/asset-folders`
- **Request Body:**
```json
{
  "name": "Product Images",
  "path": "/Product Images",
  "parentFolderId": null
}
```
- **Service:** `cms-media.ts`
- **Tables:** `cms_asset_folders`
- **Nesting:** Folders support parent-child hierarchy via `parentFolderId`
- **Validation:** Cannot move folder into itself (circular reference check)
- **Result:** Folder appears in tree with `assetCount: 0`

### Step 3: Author Uploads Asset

- **Actor:** CMS Author
- **Screen:** `/cms/media` → "Upload" button → file picker
- **API (upload):** `POST /api/upload` (file → storage) → returns URL
- **API (metadata):** `POST /api/cms/assets`
- **Request Body:**
```json
{
  "url": "/storage/uploads/abc123.jpg",
  "mimeType": "image/jpeg",
  "sizeBytes": 245760,
  "title": "Wealth Advisory Hero Banner",
  "description": "Homepage banner for Wealth Advisory product",
  "category": "image",
  "folderId": "folder_uuid"
}
```
- **Service:** `cms-media.ts`
- **Tables:** `cms_assets`
- **URL Normalization:** Proxy URLs `/api/local-upload/{id}` normalized to `/objects/uploads/{id}`
- **Categories:** `image`, `video`, `document`, `audio`
- **Storage Providers:** Local filesystem, S3, GCS, Replit Object Storage
- **Result:** Asset registered with metadata, browsable in library

### Step 4: Author Checks Asset Usage

- **Actor:** CMS Author
- **Screen:** `/cms/media` → asset context menu → "Usage"
- **API:** `GET /api/cms/assets/:id/usage`
- **Service:** `cms-media.ts`
- **Response:**
```json
{
  "unitBlocks": [
    { "blockId": "...", "unitId": "...", "unitTitle": "Introduction to Portfolios" }
  ],
  "products": [],
  "badges": [],
  "certifications": [],
  "scormPackages": [],
  "totalReferences": 1
}
```
- **Result:** Author sees where this asset is referenced across all content types

### Step 5: Author Deletes Asset

- **Actor:** CMS Author
- **Screen:** `/cms/media` → asset context menu → "Delete"
- **API:** `DELETE /api/cms/assets/:id`
- **Query Params:** `force=true` (optional, to override usage check)
- **Service:** `cms-media.ts`
- **Business Logic:**
  - Without `force`: returns 409 if asset referenced in any content
  - With `force`: deletes metadata regardless of references
  - Metadata only — file remains on storage provider until purged
- **Result:** Asset removed from library

### Step 6: Author Manages Folder Hierarchy

- **Actor:** CMS Author
- **Screen:** `/cms/media` → folder tree
- **Operations:**
  - **Rename:** `PATCH /api/cms/asset-folders/:id` → `{ "name": "New Name" }`
  - **Move:** `PATCH /api/cms/asset-folders/:id` → `{ "parentFolderId": "new_parent_uuid" }`
  - **Delete:** `DELETE /api/cms/asset-folders/:id` → moves contained assets to root (orphans them)
- **Tables:** `cms_asset_folders`
- **Result:** Folder structure reorganized without losing assets

---

### Step 7: Author Opens Taxonomy Manager

- **Actor:** CMS Author
- **Screen:** `/cms/taxonomy`
- **APIs (parallel):**
  - `GET /api/cms/skill-categories`
  - `GET /api/cms/skills`
  - `GET /api/cms/topics`
  - `GET /api/cms/personas`
- **Service:** `cms-taxonomy.ts`
- **Tables:** `cms_skill_categories`, `cms_skills`, `cms_topics`, `cms_personas`
- **Result:** Tabbed view showing all taxonomy entities

### Step 8: Author Creates Skill Category & Skills

- **Actor:** CMS Author
- **Screen:** `/cms/taxonomy` → Skills tab
- **API (category):** `POST /api/cms/skill-categories`
- **Request Body:**
```json
{
  "categoryKey": "financial-planning",
  "name": "Financial Planning"
}
```
- **API (skill):** `POST /api/cms/skills`
- **Request Body:**
```json
{
  "skillKey": "portfolio-analysis",
  "name": "Portfolio Analysis",
  "categoryId": "category_uuid",
  "description": "Ability to evaluate and rebalance investment portfolios"
}
```
- **Tables:** `cms_skill_categories`, `cms_skills`
- **Result:** Skills organized under categories for content tagging

### Step 9: Author Creates Topics

- **Actor:** CMS Author
- **Screen:** `/cms/taxonomy` → Topics tab
- **API:** `POST /api/cms/topics`
- **Request Body:**
```json
{
  "topicKey": "wealth-management",
  "name": "Wealth Management",
  "description": "Content related to high-net-worth client advisory"
}
```
- **Tables:** `cms_topics`
- **Result:** Topic available for product and unit tagging

### Step 10: Author Creates Personas

- **Actor:** CMS Author
- **Screen:** `/cms/taxonomy` → Personas tab
- **API:** `POST /api/cms/personas`
- **Request Body:**
```json
{
  "personaKey": "rm-senior",
  "name": "Senior Relationship Manager",
  "description": "10+ years experience, manages HNI portfolios > $5M"
}
```
- **Tables:** `cms_personas`
- **Usage:** Products and units tagged with target personas for content targeting
- **Result:** Persona created for audience segmentation

### Step 11: Author Tags Content with Taxonomy

- **Actor:** CMS Author
- **Screen:** `/cms/products/:id` or `/cms/units/:id/edit`
- **APIs:**
  - **Product Topics:** `POST /api/cms/products/:productId/topics` → `{ "topicId": "..." }`
  - **Product Personas:** `POST /api/cms/products/:productId/personas` → `{ "personaId": "..." }`
  - **Unit Skills:** `POST /api/cms/units/:unitId/skills` → `{ "skillId": "..." }`
  - **Unit Topics:** `POST /api/cms/units/:unitId/topics` → `{ "topicId": "..." }`
- **Removal APIs:**
  - `DELETE /api/cms/products/:productId/topics/:topicId`
  - `DELETE /api/cms/products/:productId/personas/:personaId`
  - `DELETE /api/cms/units/:unitId/skills/:skillId`
  - `DELETE /api/cms/units/:unitId/topics/:topicId`
- **Bulk Query:** `GET /api/cms/product-topic-links` and `GET /api/cms/product-skill-links`
- **Result:** Content classified for search, filtering, and recommendation

---

### Step 12: Author Manages FAQ Knowledge Base

- **Actor:** CMS Author
- **Screen:** `/cms/knowledge`
- **CRUD APIs:**
  - **List:** `GET /api/cms/faqs`
  - **Create:** `POST /api/cms/faqs` → `{ "question": "...", "answer": "..." }`
  - **Update:** `PUT /api/cms/faqs/:id` → `{ "question": "...", "answer": "..." }`
  - **Delete:** `DELETE /api/cms/faqs/:id`
- **Link to Product:** `POST /api/cms/products/:productId/faqs` → `{ "faqId": "...", "orderIndex": 0 }`
- **Service:** `cms-taxonomy.ts`
- **Tables:** `cms_faqs`, `product_faqs`
- **Auth:** System role `admin` or `author`
- **Result:** FAQs linked to specific products, shown on learner product detail pages

### Step 13: Author Manages Glossary

- **Actor:** CMS Author
- **Screen:** `/cms/knowledge` → Glossary tab
- **CRUD APIs:**
  - **List:** `GET /api/cms/glossary`
  - **Create:** `POST /api/cms/glossary` → `{ "termKey": "nav", "term": "Net Asset Value", "definition": "...", "examples": ["..."] }`
  - **Update:** `PUT /api/cms/glossary/:id`
  - **Delete:** `DELETE /api/cms/glossary/:id`
- **Tables:** `cms_glossary_terms`
- **Result:** Domain terminology defined for learner reference

### Step 14: Author Manages Tips

- **Actor:** CMS Author
- **Screen:** `/cms/tips`
- **CRUD APIs:**
  - **List:** `GET /api/cms/tips`
  - **Create:** `POST /api/cms/tips` → `{ "title": "...", "content": "...", "category": "Wealth Management", "tags": ["portfolio"], "status": "draft" }`
  - **Update:** `PUT /api/cms/tips/:id` (if status → published, sets `publishedAt`)
  - **Delete:** `DELETE /api/cms/tips/:id`
- **AI Generation:** `POST /api/cms/tips/ai-generate`
  - **Request:** `{ "category": "Wealth Management", "count": 10, "customPrompt": null }`
  - **Response:** `{ "generated": 10, "tips": [...] }` — all saved as `status: draft`
  - **Categories:** Wealth Management, Banking & Lending, Capital Markets, Insurance, Regulatory & Compliance, General BFSI
  - **Requires:** `OPENAI_API_KEY` env var (503 if missing)
- **Tables:** `cms_tips`
- **Result:** Micro-learning tips displayed to learners as daily knowledge bites

## Sequence Diagram

```
CMS Author       Server              Database         Storage
  │                 │                   │                │
  │ POST /asset-folders                 │                │
  │ ───────────────►│ INSERT folder     │                │
  │                 │ ─────────────────►│                │
  │                 │                   │                │
  │ POST /upload (file) ────────────────────────────────►│
  │ ◄──────────────────────────────────────────────────  │
  │                 │                   │                │
  │ POST /assets (metadata)             │                │
  │ ───────────────►│ INSERT asset      │                │
  │                 │ ─────────────────►│                │
  │                 │                   │                │
  │ POST /skills    │                   │                │
  │ ───────────────►│ INSERT skill      │                │
  │                 │ ─────────────────►│                │
  │                 │                   │                │
  │ POST /topics    │                   │                │
  │ ───────────────►│ INSERT topic      │                │
  │                 │ ─────────────────►│                │
  │                 │                   │                │
  │ POST /units/:id/skills              │                │
  │ ───────────────►│ INSERT unit_skill │                │
  │                 │ ─────────────────►│                │
  │                 │                   │                │
  │ POST /faqs      │                   │                │
  │ ───────────────►│ INSERT FAQ        │                │
  │                 │ ─────────────────►│                │
  │                 │                   │                │
  │ POST /tips/ai-generate              │    OpenAI      │
  │ ───────────────►│ GPT-4o-mini call ──────────────── │
  │                 │ ◄─────────────────────────────────  │
  │                 │ INSERT tips       │                │
  │                 │ ─────────────────►│                │
```

## Tables Involved

| Table | Purpose |
|-------|---------|
| `cms_assets` | File metadata (URL, type, size, category, folder) |
| `cms_asset_folders` | Folder hierarchy for asset organization |
| `cms_skill_categories` | Skill category groupings |
| `cms_skills` | Individual skills for content tagging |
| `cms_topics` | Topic taxonomy for content classification |
| `cms_personas` | Learner persona archetypes for targeting |
| `cms_faqs` | FAQ knowledge base entries |
| `product_faqs` | Product-to-FAQ linkage |
| `cms_glossary_terms` | Domain terminology definitions |
| `cms_tips` | Micro-learning tip content |
