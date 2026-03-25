# Service: CMS_MEDIA

## Module
`server/modules/cms-media.ts`

## Purpose
Digital asset management — upload, organize, tag, and retrieve media files (images, videos, documents, SCORM zips) used across CMS content. Supports folder-based organization.

## Endpoints (11)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/assets` | List all assets (paginated, filterable) |
| GET | `/api/cms/assets/:id` | Get single asset details |
| POST | `/api/cms/assets` | Upload new asset |
| PATCH | `/api/cms/assets/:id` | Update asset metadata (title, tags, folder) |
| GET | `/api/cms/assets/:id/usage` | Check where asset is used in content |
| DELETE | `/api/cms/assets/:id` | Delete asset |
| GET | `/api/cms/asset-folders` | List asset folders (tree) |
| GET | `/api/cms/asset-folders/all` | Flat list of all folders |
| POST | `/api/cms/asset-folders` | Create folder |
| PATCH | `/api/cms/asset-folders/:id` | Rename/move folder |
| DELETE | `/api/cms/asset-folders/:id` | Delete folder |

## Auth
CMS author/admin role required.

## Dependencies
- Tables: `cms_assets`, `cms_asset_folders`
- File storage: local `uploads/` directory or configured storage

## Key Concepts
- Assets are typed: `image`, `video`, `document`, `scorm`, `audio`
- Folders provide hierarchical organization
- Usage tracking prevents deletion of in-use assets
