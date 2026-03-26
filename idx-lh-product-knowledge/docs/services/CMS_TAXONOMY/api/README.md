# CMS_TAXONOMY — API Reference

> **Module:** `server/modules/cms-taxonomy.ts` | **Endpoints:** ~27

## Skill Categories & Skills

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/skill-categories` | List skill categories |
| POST | `/api/cms/skill-categories` | Add category |
| GET | `/api/cms/skills` | List skills |
| POST | `/api/cms/skills` | Add skill |

## Topics & Personas

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/topics` | List topics |
| POST | `/api/cms/topics` | Add topic |
| GET | `/api/cms/personas` | List personas |
| POST | `/api/cms/personas` | Add persona |
| GET | `/api/cms/product-topic-links` | Product-topic links |
| GET | `/api/cms/product-skill-links` | Product-skill links |

## FAQs

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/faqs` | All FAQs |
| POST | `/api/cms/faqs` | Create FAQ |
| PUT | `/api/cms/faqs/:id` | Update FAQ |
| DELETE | `/api/cms/faqs/:id` | Delete FAQ |
| GET | `/api/cms/products/:productId/faqs` | Product FAQs |
| POST | `/api/cms/products/:productId/faqs` | Add product FAQ |
| DELETE | `/api/cms/products/:productId/faqs/:faqId` | Remove |
| GET | `/api/cms/units/:unitId/faqs` | Unit FAQs |
| POST | `/api/cms/units/:unitId/faqs` | Add unit FAQ |
| DELETE | `/api/cms/units/:unitId/faqs/:faqId` | Remove |

## Product Features

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/products/:productId/features` | Product features |
| POST | `/api/cms/products/:productId/features` | Add feature |
| DELETE | `/api/cms/products/:productId/features/:featureId` | Remove |

## Glossary & Tips

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/glossary` | Glossary terms |
| POST | `/api/cms/glossary` | Add term |
| PUT | `/api/cms/glossary/:id` | Update term |
| DELETE | `/api/cms/glossary/:id` | Delete term |
