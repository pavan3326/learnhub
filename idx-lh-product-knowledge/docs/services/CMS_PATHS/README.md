# Service: CMS_PATHS

## Module
`server/modules/cms-paths.ts`

## Purpose
Learning path management — create, edit, publish, and manage curated sequences of learning units that form structured learning journeys. Includes path-level assessments.

## Endpoints (13)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/paths` | List all learning paths |
| GET | `/api/cms/paths/:id` | Get path detail with units |
| POST | `/api/cms/paths` | Create new learning path |
| PUT | `/api/cms/paths/:id` | Update path metadata |
| DELETE | `/api/cms/paths/:id` | Delete path (with cascade) |
| POST | `/api/cms/paths/:id/status` | Change path status (draft/published/archived) |
| GET | `/api/cms/paths/:pathId/units` | List units in path (ordered) |
| POST | `/api/cms/paths/:pathId/units` | Add unit to path |
| DELETE | `/api/cms/paths/:pathId/units/:unitId` | Remove unit from path |
| PUT | `/api/cms/paths/:pathId/units/reorder` | Reorder units in path |
| GET | `/api/cms/paths/:pathId/assessments` | List path assessments |
| POST | `/api/cms/paths/:pathId/assessments` | Link assessment to path |
| DELETE | `/api/cms/paths/:pathId/assessments/:assessmentId` | Unlink assessment from path |

## Auth
CMS author/admin role required.

## Dependencies
- Tables: `cms_learning_paths`, `cms_learning_path_units`, `cms_path_assessments`, `cms_learning_units`

## Key Concepts
- Paths are ordered sequences of units from any product/module
- Status lifecycle: `draft` → `published` → `archived`
- Path assessments are optional capstone evaluations
- Units can belong to multiple paths (reuse via link table)
