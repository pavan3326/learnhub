# SCORM Schema — 2 Tables

## Tables

| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `scorm_packages` | SCORM package metadata | scorm |
| `scorm_runtime_data` | Per-learner CMI data | scorm |

## Key Columns — `scorm_packages`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial PK | |
| `tenant_id` | uuid FK | |
| `title` | text | from manifest |
| `version` | text | SCORM version (1.2, 2004) |
| `manifest_data` | jsonb | parsed imsmanifest.xml |
| `entry_point` | text | launch URL |
| `zip_url` | text | stored package location |
| `unit_id` | integer FK | nullable — linked unit |

## Key Columns — `scorm_runtime_data`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial PK | |
| `user_id` | integer FK | → `users.id` |
| `package_id` | integer FK | → `scorm_packages.id` |
| `cmi_data` | jsonb | full CMI datamodel |
| `completion_status` | text | `incomplete`, `completed` |
| `success_status` | text | `passed`, `failed`, `unknown` |
| `score_raw` | real | |
| `total_time` | text | ISO 8601 duration |

## Integration

- SCORM packages uploaded as ZIP, extracted on server
- Manifest parsed to extract entry point and metadata
- Runtime API (`/api/scorm/:packageId/runtime`) handles CMI get/set
- Content served via static file serving from extracted directory
- Linked to units via `scorm_packages.unit_id` or as a unit block type
