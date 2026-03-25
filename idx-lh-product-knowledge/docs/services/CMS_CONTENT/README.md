# Service: CMS_CONTENT

**File:** `server/modules/cms-content.ts`
**Identity:** Content Management — Products, Modules, Units, Blocks

## Controllers / Endpoints (~55 endpoints)

### Products
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/products` | List all products |
| GET | `/api/cms/products/:id` | Get product detail |
| POST | `/api/cms/products` | Create product |
| PUT | `/api/cms/products/:id` | Update product |
| DELETE | `/api/cms/products/:id` | Delete product |
| GET | `/api/cms/products/:id/modules` | Get product's modules (ordered) |
| POST | `/api/cms/products/:id/modules` | Link module to product |
| PUT | `/api/cms/products/:id/modules/reorder` | Reorder modules |
| DELETE | `/api/cms/products/:id/modules/:moduleId` | Unlink module |

### Modules
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/modules` | List all modules |
| GET | `/api/cms/modules/:id` | Get module detail |
| POST | `/api/cms/modules` | Create module |
| PUT | `/api/cms/modules/:id` | Update module |
| DELETE | `/api/cms/modules/:id` | Delete module |
| GET | `/api/cms/modules/:id/units` | Get module's units (ordered) |
| POST | `/api/cms/modules/:id/units` | Link unit to module |
| PUT | `/api/cms/modules/:id/units/reorder` | Reorder units |
| DELETE | `/api/cms/modules/:id/units/:unitId` | Unlink unit |

### Learning Units
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/units` | List all units |
| GET | `/api/cms/units/:id` | Get unit detail with blocks |
| POST | `/api/cms/units` | Create unit |
| PUT | `/api/cms/units/:id` | Update unit |
| DELETE | `/api/cms/units/:id` | Delete unit |

### Unit Blocks
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/units/:id/blocks` | Get unit blocks (ordered) |
| POST | `/api/cms/units/:id/blocks` | Add block to unit |
| PUT | `/api/cms/blocks/:id` | Update block |
| DELETE | `/api/cms/blocks/:id` | Delete block |
| PUT | `/api/cms/units/:id/blocks/reorder` | Reorder blocks |

### Workflow
| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/cms/:entityType/:id/transition` | Status transition (draft → review → published) |

## Dependencies

- **storage.ts** — all CMS CRUD operations
- **workflow.ts** — state machine for status transitions
- **duration-engine.ts** — auto-calculate unit/module/product durations
- **Tables:** `cms_products`, `cms_modules`, `cms_learning_units`, `cms_unit_blocks`, `cms_product_modules`, `cms_module_units`, `cms_content_versions`, `cms_entity_versions`, `cms_workflow_events`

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
