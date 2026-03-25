# Service: CMS_TAXONOMY

## Module
`server/modules/cms-taxonomy.ts`

## Purpose
Content taxonomy and metadata management — skills, topics, personas, skill categories, FAQs, glossary, features, and daily tips. Powers catalog filtering, search, and content discovery.

## Endpoints (~50)

### Skill Categories
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/skill-categories` | List all skill categories |
| POST | `/api/cms/skill-categories` | Create skill category |
| DELETE | `/api/cms/skill-categories/:id` | Delete skill category |

### Skills
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/skills` | List all skills |
| POST | `/api/cms/skills` | Create skill |
| DELETE | `/api/cms/skills/:id` | Delete skill |

### Topics
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/topics` | List all topics |
| POST | `/api/cms/topics` | Create topic |
| DELETE | `/api/cms/topics/:id` | Delete topic |

### Personas
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/personas` | List all personas |
| POST | `/api/cms/personas` | Create persona |
| DELETE | `/api/cms/personas/:id` | Delete persona |

### Product Links
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/product-topic-links` | Get product→topic mappings |
| GET | `/api/cms/product-skill-links` | Get product→skill mappings |

### Product FAQs
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/products/:productId/faqs` | List FAQs for product |
| POST | `/api/cms/products/:productId/faqs` | Add FAQ to product |
| DELETE | `/api/cms/products/:productId/faqs/:faqId` | Remove FAQ from product |

### Unit FAQs
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/units/:unitId/faqs` | List FAQs for unit |
| POST | `/api/cms/units/:unitId/faqs` | Add FAQ to unit |
| DELETE | `/api/cms/units/:unitId/faqs/:faqId` | Remove FAQ from unit |

### Product Features
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/products/:productId/features` | List features |
| POST | `/api/cms/products/:productId/features` | Add feature |
| DELETE | `/api/cms/products/:productId/features/:featureId` | Remove feature |

### Global FAQs
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/faqs` | List all FAQs |
| POST | `/api/cms/faqs` | Create FAQ |
| PUT | `/api/cms/faqs/:id` | Update FAQ |
| DELETE | `/api/cms/faqs/:id` | Delete FAQ |

### Global Features
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/features` | List all features |
| POST | `/api/cms/features` | Create feature |
| PUT | `/api/cms/features/:id` | Update feature |
| DELETE | `/api/cms/features/:id` | Delete feature |

### Glossary
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/glossary` | List glossary terms |
| POST | `/api/cms/glossary` | Create glossary term |
| PUT | `/api/cms/glossary/:id` | Update glossary term |
| DELETE | `/api/cms/glossary/:id` | Delete glossary term |

### Daily Tips
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/tips` | List all tips |
| POST | `/api/cms/tips` | Create tip |
| PUT | `/api/cms/tips/:id` | Update tip |
| DELETE | `/api/cms/tips/:id` | Delete tip |
| POST | `/api/cms/tips/ai-generate` | AI-generate tips |

## Auth
CMS author/admin role required.

## Dependencies
- Tables: `cms_skill_categories`, `cms_skills`, `cms_topics`, `cms_personas`, `cms_product_topics`, `cms_product_skills`, `cms_faqs`, `cms_unit_faqs`, `cms_glossary`, `cms_product_features`, `cms_daily_tips`
- AI: `ai-taxonomy-service.ts` for AI tip generation
