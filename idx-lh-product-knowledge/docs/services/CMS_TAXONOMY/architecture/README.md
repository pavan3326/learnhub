# CMS_TAXONOMY — Architecture

## Module Identity
- **File:** `server/modules/cms-taxonomy.ts`
- **Role:** Content taxonomy & metadata — skills, topics, personas, FAQs, glossary, features, daily tips

## Dependencies
- `ai-taxonomy-service.ts` — AI tip generation

## Database Tables
`cms_skill_categories`, `cms_skills`, `cms_topics`, `cms_role_personas`, `cms_product_personas`, `cms_product_topics`, `cms_unit_topics`, `cms_unit_skills`, `cms_faqs`, `cms_glossary_terms`, `cms_product_features`, `cms_tips`

## Key Concepts
- Taxonomy powers catalog filtering, search, and content discovery
- Skills linked at unit level, topics at product+unit level, personas at product level
- FAQs can be global, product-scoped, or unit-scoped
- Glossary provides consistent terminology definitions
