# SCORM — API Reference

> **Module:** `server/modules/scorm.ts` | **Endpoints:** 10

## CMS Management

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| POST | `/api/cms/scorm/process/:assetId` | Process uploaded SCORM zip | Yes |
| GET | `/api/cms/scorm/package/:packageId` | Package details | No |
| GET | `/api/cms/scorm/by-asset/:assetId` | Package by asset ID | No |

## Content Serving

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/scorm-packages` | List packages | Yes |
| GET | `/api/scorm-packages/:packageId/slides` | Slide/SCO listing | Yes |
| GET | `/api/scorm-content/:packageId/*` | Serve SCORM content files | No |

## Learner Runtime (SCORM API)

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| POST | `/api/learner/scorm/:unitId/initialize` | LMSInitialize | Yes |
| POST | `/api/learner/scorm/:unitId/commit` | LMSCommit | Yes |
| POST | `/api/learner/scorm/:unitId/finish` | LMSFinish | Yes |
| GET | `/api/learner/scorm/:unitId/data` | LMSGetValue | Yes |
