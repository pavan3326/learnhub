# Service: SCORM

## Module
`server/modules/scorm.ts`

## Purpose
SCORM 1.2/2004 package management and runtime — upload processing, content extraction, iframe serving, and learner runtime data (initialize, commit, finish). Bridges external SCORM content with LearnHub's progress tracking.

## Endpoints (10)

### CMS Management
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/cms/scorm/process/:assetId` | Process uploaded SCORM zip (extract, parse manifest) |
| GET | `/api/cms/scorm/package/:packageId` | Get SCORM package details |
| GET | `/api/cms/scorm/by-asset/:assetId` | Get SCORM package by source asset ID |

### Content Serving
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/scorm-packages` | List all SCORM packages |
| GET | `/api/scorm-packages/:packageId/slides` | Get slide/SCO listing |
| GET | `/api/scorm-content/:packageId/*` | Serve SCORM content files (HTML, JS, CSS, media) |

### Learner Runtime (SCORM API)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/learner/scorm/:unitId/initialize` | LMSInitialize — start SCORM session |
| POST | `/api/learner/scorm/:unitId/commit` | LMSCommit — save runtime data |
| POST | `/api/learner/scorm/:unitId/finish` | LMSFinish — end session, update progress |
| GET | `/api/learner/scorm/:unitId/data` | LMSGetValue — retrieve runtime data |

## Auth
CMS endpoints require author/admin. Learner runtime requires authenticated learner with enrollment.

## Dependencies
- `scorm-processor.ts` — ZIP extraction, imsmanifest.xml parsing
- Tables: `scorm_packages`, `scorm_runtime_data`, `cms_unit_progress`
- File system: extracted SCORM packages served from disk

## Key Concepts
- SCORM zip uploaded as asset → processed into package → linked to learning unit
- Runtime data persisted per-learner per-unit (cmi.core.lesson_status, cmi.core.score.raw, etc.)
- `finish` endpoint maps SCORM completion to LearnHub unit progress
- Content served via express static middleware with package-scoped paths
