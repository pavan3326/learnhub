# STUDIO — Architecture

## Module Identity
- **File:** `server/modules/studio.ts`
- **Role:** Content Studio — bulk import/export of learning content

## Database Tables
`cms_products`, `cms_modules`, `cms_learning_units`, `cms_content_blocks`, `cms_product_modules`, `cms_module_units`, `studio_imports`

## Key Concepts
- **Preview → Confirm** two-step workflow prevents accidental bulk creation
- Preview validates structure, detects duplicates, shows diff
- Import creates full content hierarchy (Product → Module → Unit → Block)
- Export produces structured JSON/Excel for backup or cross-environment migration
- Backfill repairs imports that may have missing fields
