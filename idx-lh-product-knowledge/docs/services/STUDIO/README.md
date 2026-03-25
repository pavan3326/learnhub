# Service: STUDIO

## Module
`server/modules/studio.ts`

## Purpose
Content Studio — bulk import/export of learning content. Supports Excel/CSV structured imports with preview, validation, and confirmation workflow. Also provides export for backup/migration.

## Endpoints (6)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/studio/projects` | List all studio projects (imports/exports) |
| GET | `/api/cms/studio/projects/:projectId/export` | Export project as structured data |
| POST | `/api/cms/studio/import/preview` | Preview import — parse file, validate, show what will be created |
| POST | `/api/cms/studio/import/confirm` | Confirm import — create products, modules, units, blocks |
| GET | `/api/cms/studio/imports` | List import history |
| POST | `/api/cms/studio/imports/backfill` | Backfill missing data from prior imports |

## Auth
CMS author/admin role required.

## Dependencies
- Tables: `cms_products`, `cms_modules`, `cms_learning_units`, `cms_content_blocks`, `cms_product_modules`, `cms_module_units`, `studio_imports`
- File parsing: Excel/CSV parsing for structured content import

## Key Concepts
- **Preview → Confirm** two-step workflow prevents accidental bulk creation
- Preview validates structure, detects duplicates, shows diff
- Import creates full content hierarchy (Product → Module → Unit → Block)
- Export produces structured JSON/Excel for backup or cross-environment migration
- Backfill repairs imports that may have missing fields
