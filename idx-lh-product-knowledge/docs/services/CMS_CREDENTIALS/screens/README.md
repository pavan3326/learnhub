# CMS_CREDENTIALS — Screen Mappings

| Route | Screen | Key Endpoints |
|-------|--------|--------------|
| `/cms/badges` | Badge management | `GET /api/cms/badges`, badge CRUD |
| `/cms/badges/:id` | Badge editor & rules | `GET /api/cms/badges/:id`, rules CRUD |
| `/cms/badges/analytics` | Badge analytics | `GET /api/cms/badges/analytics` |
| `/cms/certifications` | Certification management | `GET /api/cms/certifications`, cert CRUD |
| `/cms/certifications/:id` | Cert rules & issuance | `GET /api/cms/certifications/:id`, rules CRUD, PDF preview |
| `/achievements` | Learner achievements (consumer) | `GET /api/learner/achievements` |
| `/certificates` | Learner certificates (consumer) | `GET /api/certificates/:id/download` |
