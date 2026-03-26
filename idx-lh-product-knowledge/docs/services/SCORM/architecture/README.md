# SCORM — Architecture

## Module Identity
- **File:** `server/modules/scorm.ts`
- **Role:** SCORM 1.2/2004 package management & runtime

## Dependencies

| Dependency | Purpose |
|-----------|---------|
| `scorm-processor.ts` | ZIP extraction, imsmanifest.xml parsing |

## Database Tables
`scorm_packages`, `scorm_runtime_data`, `cms_unit_progress`

## Key Concepts
- SCORM zip uploaded as asset → processed into package → linked to learning unit
- Runtime data persisted per-learner per-unit (cmi.core.lesson_status, cmi.core.score.raw, etc.)
- `finish` endpoint maps SCORM completion to LearnHub unit progress
- Content served via express static middleware with package-scoped paths
- SHA256 deduplication for extracted content files
