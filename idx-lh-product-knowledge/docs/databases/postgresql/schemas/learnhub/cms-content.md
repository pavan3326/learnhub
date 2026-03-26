# CMS Content Schema — 18 Tables

## Tables

| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `cms_tenants` | Multi-tenant root | cms-content |
| `cms_products` | Product academies | cms-content |
| `cms_modules` | Content modules | cms-content |
| `cms_learning_units` | Learning units | cms-content |
| `cms_product_modules` | Product ↔ Module link (ordered) | cms-content |
| `cms_module_units` | Module ↔ Unit link (ordered) | cms-content |
| `cms_unit_blocks` | Rich content blocks within units | cms-content |
| `cms_learning_paths` | Curated learning paths | cms-paths |
| `cms_learning_path_units` | Path ↔ Unit link (ordered) | cms-paths |
| `cms_product_paths` | Product ↔ Path link | cms-paths |
| `cms_assets` | Media library | cms-media |
| `cms_asset_folders` | Asset folder organization | cms-media |
| `cms_content_versions` | Content version snapshots | cms-content |
| `cms_entity_versions` | Entity version history | cms-content |
| `cms_workflow_events` | Status transition log | cms-workflow |
| `cms_features` | Feature definitions | cms-taxonomy |
| `cms_product_features` | Product ↔ Feature link | cms-taxonomy |
| `cms_studio_imports` | External studio imports | studio |

## Key Columns — `cms_products`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial PK | |
| `tenant_id` | uuid FK | → `cms_tenants.tenant_id` |
| `title` | text | |
| `slug` | text | URL-safe identifier |
| `description` | text | |
| `thumbnail_url` | text | |
| `status` | text | `draft`, `in_review`, `approved`, `published`, `archived` |
| `created_by` | integer FK | → `users.id` |
| `created_at` | timestamp | |
| `updated_at` | timestamp | |

## Content Hierarchy

```
cms_tenants
  └── cms_products
        ├── cms_product_modules (ordered)
        │     └── cms_modules
        │           ├── cms_module_units (ordered)
        │           │     └── cms_learning_units
        │           │           └── cms_unit_blocks (ordered)
        │           └── ... 
        └── cms_product_paths
              └── cms_learning_paths
                    └── cms_learning_path_units (ordered)
```

## Workflow States

`draft` → `in_review` → `approved` → `published` → `archived`

Transitions logged in `cms_workflow_events` with actor, action, and timestamp.

## Versioning

- `cms_content_versions`: snapshot of entity JSON at version point
- `cms_entity_versions`: per-entity version counter with diff metadata
