# CMS_PATHS — Architecture

## Module Identity
- **File:** `server/modules/cms-paths.ts`
- **Role:** Learning path management — curated sequences of learning units

## Key Concepts
- Paths are ordered sequences of units from any product/module
- Status lifecycle: `draft` → `published` → `archived`
- Path assessments are optional capstone evaluations
- Units can belong to multiple paths (reuse via link table)

## Database Tables
`cms_learning_paths`, `cms_learning_path_units`, `cms_path_assessments`, `cms_learning_units`
