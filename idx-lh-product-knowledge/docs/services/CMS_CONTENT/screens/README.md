# CMS_CONTENT — Screen Mappings

| Route | Screen | Key Endpoints |
|-------|--------|--------------|
| `/cms` | CMS Dashboard | `GET /api/cms/stats` |
| `/cms/products` | Product list | `GET /api/cms/products` |
| `/cms/products/:id` | Product editor | `GET /api/cms/products/:id`, `PUT`, modules/paths/taxonomy links |
| `/cms/modules` | Module list | `GET /api/cms/modules` |
| `/cms/modules/:id` | Module editor | `GET /api/cms/modules/:id`, units links |
| `/cms/units` | Unit list | `GET /api/cms/units` |
| `/cms/units/:id` | Unit detail | `GET /api/cms/units/:id`, blocks, skills, topics |
| `/cms/units/:id/edit` | Unit block editor | Block CRUD endpoints |
