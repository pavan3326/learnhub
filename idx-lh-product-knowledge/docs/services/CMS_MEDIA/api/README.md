# CMS_MEDIA — API Reference

> **Module:** `server/modules/cms-media.ts` | **Endpoints:** 11

## Endpoints

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/cms/assets` | List all assets (paginated) | No |
| GET | `/api/cms/assets/:id` | Asset detail | No |
| POST | `/api/cms/assets` | Upload new asset | Yes |
| PATCH | `/api/cms/assets/:id` | Update asset metadata | Yes |
| GET | `/api/cms/assets/:id/usage` | Check where asset is used | Yes |
| DELETE | `/api/cms/assets/:id` | Delete asset | Yes |
| GET | `/api/cms/asset-folders` | List folders (tree) | No |
| POST | `/api/cms/asset-folders` | Create folder | Yes |
| PATCH | `/api/cms/asset-folders/:id` | Rename/move folder | Yes |
| DELETE | `/api/cms/asset-folders/:id` | Delete folder | Yes |
| GET | `/api/cms/asset-folders/all` | Flat list of all folders | No |
