# Journey J19: Studio Import & Content Integration

## Overview

A CMS author imports content from external WealthForce Studio projects into the LearnHub CMS. This journey covers the full import pipeline: browsing available Studio projects, previewing import impact, executing the import with conflict resolution, and linking imported units into existing products and modules. It also covers the CMS settings and about pages.

## Consoles Involved

| Console | Role |
|---------|------|
| **CMS Console** | All steps |

## Steps

### Step 1: Author Opens Studio Import

- **Actor:** CMS Author
- **Screen:** `/cms/studio-import`
- **API:** `GET /api/cms/studio/projects`
- **Service:** `studio.ts`
- **Auth:** System role `admin` or `author`
- **Response:**
```json
[
  {
    "projectId": "studio_proj_001",
    "title": "Wealth Advisory Fundamentals",
    "description": "12-module curriculum from Studio",
    "moduleCount": 12,
    "unitCount": 48,
    "createdAt": "2025-03-01T00:00:00Z",
    "lastUpdatedAt": "2025-06-10T00:00:00Z"
  }
]
```
- **Result:** List of available Studio projects for import

### Step 2: Author Previews Import

- **Actor:** CMS Author
- **Screen:** `/cms/studio-import` → select project → "Preview Import"
- **API:** `POST /api/cms/studio/import-preview`
- **Request Body:**
```json
{
  "projectId": "studio_proj_001"
}
```
- **Service:** `studio.ts`
- **Business Logic:**
  - Reads the full project export from Studio
  - Checks for conflicts with existing CMS content (duplicate keys, titles)
  - Shows what will be created vs what already exists
  - **No database writes** — preview only
- **Response:**
```json
{
  "project": { "projectId": "...", "title": "..." },
  "preview": {
    "newModules": 12,
    "newUnits": 45,
    "existingUnits": 3,
    "conflicts": [
      {
        "entityType": "unit",
        "studioKey": "intro-to-wealth",
        "existingId": "unit_uuid",
        "existingTitle": "Introduction to Wealth Management",
        "action": "skip"
      }
    ],
    "totalAssets": 28
  }
}
```
- **Result:** Author reviews impact before committing

### Step 3: Author Executes Import

- **Actor:** CMS Author
- **Screen:** `/cms/studio-import` → "Confirm Import" button
- **API:** `POST /api/cms/studio-import`
- **Request Body:**
```json
{
  "projectId": "studio_proj_001",
  "conflictResolution": "skip",
  "targetProductId": "product_uuid"
}
```
- **Service:** `studio.ts`
- **Tables:** `cms_products`, `cms_modules`, `cms_learning_units`, `cms_content_blocks`
- **Business Logic:**
  1. Import modules as new `cms_modules` entries
  2. Import units as new `cms_learning_units` with content blocks
  3. Handle conflicts based on resolution strategy: `skip` (ignore existing), `overwrite` (replace), `duplicate` (create new)
  4. If `targetProductId` specified: link imported modules to existing product
  5. All imported content created in `draft` status
  6. Log audit entries for each imported entity
- **Conflict Resolution Strategies:**
  - `skip` — Do not import entities that already exist
  - `overwrite` — Replace existing content with Studio version
  - `duplicate` — Import as new entity with modified key
- **Result:** Content imported and available in CMS for review

### Step 4: Author Gets Studio Project Export

- **Actor:** CMS Author (for inspection)
- **API:** `GET /api/cms/studio/projects/:projectId/export`
- **Service:** `studio.ts`
- **Response:** Full project data structure with all modules, units, blocks, and asset references
- **Result:** Raw export data for manual inspection or custom processing

---

### Step 5: Author Views CMS Dashboard

- **Actor:** CMS Author
- **Screen:** `/cms`
- **API:** `GET /api/cms/stats`
- **Service:** `cms-content.ts`
- **Response:**
```json
{
  "totalProducts": 12,
  "publishedProducts": 8,
  "draftProducts": 4,
  "totalModules": 45,
  "totalUnits": 180,
  "totalAssessments": 24,
  "totalPaths": 8,
  "totalBadges": 15,
  "totalCertifications": 5,
  "recentActivity": [...]
}
```
- **Result:** CMS dashboard with content statistics and recent changes

### Step 6: Author Views Content Reuse

- **Actor:** CMS Author
- **Screen:** `/cms/units/:id` → "Used In" tab
- **API:** `GET /api/cms/units/:unitId/used-in`
- **Service:** `cms-content.ts`
- **Tables:** `cms_modules`, `cms_learning_path_units`
- **Response:**
```json
{
  "modules": [
    { "moduleId": "...", "moduleTitle": "...", "productTitle": "..." }
  ],
  "paths": [
    { "pathId": "...", "pathTitle": "..." }
  ]
}
```
- **Business Logic:** Shows all modules and learning paths that reference this unit, enabling safe editing with awareness of downstream impact
- **Result:** Author sees full dependency tree before making changes

### Step 7: Author Manages CMS Settings

- **Actor:** CMS Author / Admin
- **Screen:** `/cms/settings`
- **API:** `GET /api/admin/platform-settings?prefix=cms.`
- **Settings:**
  - `cms.default_difficulty` — Default difficulty for new products
  - `cms.auto_compute_duration` — Auto-compute duration on save
  - `cms.quick_publish_enabled` — Allow quick-publish workflow
  - `cms.max_upload_size_mb` — Maximum asset upload size
- **Result:** CMS-specific behavior configured

### Step 8: View CMS About Page

- **Actor:** Any CMS user
- **Screen:** `/cms/about`
- **Content:** Platform version, build info, feature flags, support contact
- **Result:** Meta-information about the CMS platform

## Sequence Diagram

```
CMS Author        Server              Studio API        Database
  │                  │                    │                │
  │ GET /studio/projects                  │                │
  │ ────────────────►│ List projects      │                │
  │                  │ ──────────────────►│                │
  │                  │ ◄─────────────────│                │
  │ ◄────────────────│ [ projects ]      │                │
  │                  │                    │                │
  │ POST /import-preview                  │                │
  │ ────────────────►│ Fetch export       │                │
  │                  │ ──────────────────►│                │
  │                  │ ◄─────────────────│                │
  │                  │ Check conflicts    │                │
  │                  │ ──────────────────────────────────►│
  │ ◄────────────────│ { preview }        │                │
  │                  │                    │                │
  │ POST /studio-import                   │                │
  │ ────────────────►│ Fetch export       │                │
  │                  │ ──────────────────►│                │
  │                  │ INSERT modules     │                │
  │                  │ ──────────────────────────────────►│
  │                  │ INSERT units       │                │
  │                  │ ──────────────────────────────────►│
  │                  │ INSERT blocks      │                │
  │                  │ ──────────────────────────────────►│
  │                  │ LOG audit ─────────────────────────►│
  │ ◄────────────────│ { imported }       │                │
```

## Tables Involved

| Table | Purpose |
|-------|---------|
| `cms_products` | Target product for imported content |
| `cms_modules` | Imported module definitions |
| `cms_learning_units` | Imported unit content |
| `cms_content_blocks` | Unit content blocks (text, media, interactive) |
| `cms_assets` | Asset references from imported content |
| `audit_logs` | Import operation audit trail |
| `platform_settings` | CMS configuration settings |
