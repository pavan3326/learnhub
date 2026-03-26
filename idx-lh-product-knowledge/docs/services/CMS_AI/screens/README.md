# CMS_AI — Screen Mappings

| Route | Screen | Key Endpoints |
|-------|--------|--------------|
| `/cms/paths` | Learning path list (AI generate button) | `POST /api/cms/ai/generate-path`, `POST /api/cms/ai/accept-path` |
| `/cms/paths/:id` | Path editor (AI extend) | `POST /api/cms/ai/extend-path`, `POST /api/cms/ai/infer-prerequisites` |
| `/cms/badges` | Badge management (AI generate) | `POST /api/cms/ai/generate-path-badge`, `POST /api/cms/ai/save-path-badge` |
| `/cms/certifications/:id` | Cert editor (AI refine) | `POST /api/cms/ai/refine-certificate-template` |
