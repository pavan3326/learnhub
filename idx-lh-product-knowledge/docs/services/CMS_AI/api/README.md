# CMS_AI — API Reference

> **Module:** `server/modules/cms-ai.ts`
> **Total Endpoints:** 9
> **Auth:** All require `admin` or `author` role

## Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/cms/ai/generate-path` | Goal-driven learning path generation |
| POST | `/api/cms/ai/cluster-paths` | Content-first clustering into paths |
| POST | `/api/cms/ai/extend-path` | Smart extension of existing path |
| POST | `/api/cms/ai/infer-prerequisites` | Auto-infer unit prerequisites |
| POST | `/api/cms/ai/apply-prerequisites` | Apply inferred prerequisites to units |
| POST | `/api/cms/ai/generate-path-badge` | Generate badge for a learning path |
| POST | `/api/cms/ai/save-path-badge` | Save AI-generated badge to DB |
| POST | `/api/cms/ai/accept-path` | Accept AI suggestion: create path + units + badge + cert + assessment |
| POST | `/api/cms/ai/refine-certificate-template` | AI-driven certificate template styling |
