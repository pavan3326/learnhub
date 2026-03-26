# CMS_CONTENT — Architecture

## Module Identity

- **File:** `server/modules/cms-content.ts`
- **Role:** Content Management — Products, Modules, Units, Blocks

## Content Hierarchy

```
Product (Academy)
  └── Module (via cms_product_modules, ordered)
       └── Learning Unit (via cms_module_units, ordered)
            └── Block (via cms_unit_blocks, ordered)
                 Types: rich_text | video | file | callout | code |
                         external_link | image | scorm | audio
```

## Reuse Model

- Modules can be shared across multiple Products
- Units can be shared across multiple Modules
- Units can also be linked to Learning Paths independently
- All link tables have `order_index` for sequencing and `is_required` for mandatory tracking

## Dependencies

| Dependency | Purpose |
|-----------|---------|
| `storage.ts` | All CMS CRUD operations |
| `workflow.ts` | State machine for status transitions |
| `duration-engine.ts` | Auto-calculate unit/module/product durations |

## Database Tables

`cms_products`, `cms_modules`, `cms_learning_units`, `cms_unit_blocks`, `cms_product_modules`, `cms_module_units`, `cms_content_versions`, `cms_entity_versions`, `cms_workflow_events`, `cms_product_paths`

## Status Lifecycle

```
draft → in_review → approved → published → archived
```
- Transitions governed by workflow engine with role-based permissions
- Each transition logged in `cms_workflow_events`
