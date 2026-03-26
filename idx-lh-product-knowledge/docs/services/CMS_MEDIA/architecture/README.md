# CMS_MEDIA — Architecture

## Module Identity
- **File:** `server/modules/cms-media.ts`
- **Role:** Digital asset management — upload, organize, tag, retrieve media files

## Key Concepts
- Assets typed: `image`, `video`, `document`, `scorm`, `audio`
- Folders provide hierarchical organization
- Usage tracking prevents deletion of in-use assets

## Database Tables
`cms_assets`, `cms_asset_folders`

## Dependencies
- File storage: local `uploads/` directory or configured storage
