# CMS Taxonomy Schema — 12 Tables

## Tables

| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `cms_skill_categories` | Skill groupings | cms-taxonomy |
| `cms_skills` | Individual skills | cms-taxonomy |
| `cms_topics` | Content topics | cms-taxonomy |
| `cms_role_personas` | Target role definitions | cms-taxonomy |
| `cms_product_personas` | Product ↔ Persona link | cms-taxonomy |
| `cms_product_topics` | Product ↔ Topic link | cms-taxonomy |
| `cms_unit_topics` | Unit ↔ Topic link | cms-taxonomy |
| `cms_unit_skills` | Unit ↔ Skill link | cms-taxonomy |
| `cms_faqs` | FAQ entries | cms-taxonomy |
| `cms_glossary_terms` | Glossary definitions | cms-taxonomy |
| `cms_unit_prerequisites` | Unit prerequisite rules | cms-taxonomy |
| `cms_tips` | Platform tips | cms-taxonomy |

## Taxonomy Hierarchy

```
cms_skill_categories
  └── cms_skills
        └── cms_unit_skills → cms_learning_units

cms_topics
  ├── cms_product_topics → cms_products
  └── cms_unit_topics → cms_learning_units

cms_role_personas
  └── cms_product_personas → cms_products
```

## FAQs & Glossary

- `cms_faqs`: per-product FAQ entries with `question`, `answer`, `sort_order`
- `cms_glossary_terms`: global glossary with `term`, `definition`, `category`
- `cms_tips`: platform-wide tips displayed contextually with `category`, `content`, `display_context`

## Prerequisites

- `cms_unit_prerequisites`: defines prerequisite units that must be completed before access
- Links `unit_id` → `prerequisite_unit_id` with optional `prerequisite_type`
