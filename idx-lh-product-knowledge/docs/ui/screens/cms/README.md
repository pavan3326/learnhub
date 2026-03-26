# CMS Console — Screen Documentation

> 22 routes | Role: `admin`, `author` | Prefix: `/cms/*`

## Routes

| Route | Component | Purpose |
|-------|-----------|---------|
| `/cms` | `pages/cms/dashboard.tsx` | CMS dashboard: content stats, recent activity |
| `/cms/products` | `pages/cms/products.tsx` | Product list & CRUD |
| `/cms/products/:id` | `pages/cms/product-detail.tsx` | Product editor: modules, paths, taxonomy |
| `/cms/modules` | `pages/cms/modules.tsx` | Module list & CRUD |
| `/cms/modules/:id` | `pages/cms/module-detail.tsx` | Module editor: linked units |
| `/cms/units` | `pages/cms/units.tsx` | Unit list & CRUD |
| `/cms/units/:id/edit` | `pages/cms/unit-editor.tsx` | Block-level unit editor |
| `/cms/units/:id` | `pages/cms/unit-detail.tsx` | Unit detail & blocks |
| `/cms/paths` | `pages/cms/paths.tsx` | Learning path list |
| `/cms/paths/:id` | `pages/cms/path-detail.tsx` | Path editor: linked units |
| `/cms/assessments` | `pages/cms/assessments.tsx` | Assessment list |
| `/cms/assessments/:id` | `pages/cms/assessment-detail.tsx` | Assessment editor: questions, settings |
| `/cms/simstudio` | `pages/cms/simstudio.tsx` | Simulation studio |
| `/cms/certifications` | `pages/cms/certifications.tsx` | Certification management |
| `/cms/certifications/:id` | `pages/cms/certification-detail.tsx` | Cert rules & issuance |
| `/cms/badges` | `pages/cms/badges.tsx` | Badge management |
| `/cms/badges/analytics` | `pages/cms/badge-analytics.tsx` | Badge issuance analytics |
| `/cms/badges/:id` | `pages/cms/badge-detail.tsx` | Badge editor & rules |
| `/cms/media` | `pages/cms/media.tsx` | Media library & upload |
| `/cms/taxonomy` | `pages/cms/taxonomy.tsx` | Skills, topics, personas, FAQs, glossary |
| `/cms/audit-trail` | `pages/cms/audit-trail.tsx` | CMS activity audit log |
| `/cms/studio-import` | `pages/cms/studio-import.tsx` | Import from external studio |

## Key Screens

### Product Editor (`/cms/products/:id`)
- **Tabs**: Details, Modules, Paths, Taxonomy, FAQs, Features
- **Module linker**: drag-and-drop reordering
- **Workflow controls**: status transitions with role checks
- **AI path generation** button

### Unit Editor (`/cms/units/:id/edit`)
- **Block canvas**: add/edit/reorder content blocks
- **Block types**: rich text (TinyMCE), video, file, callout, code, SCORM, image, audio
- **Assessment linker**: attach quiz/exam to unit
- **Skill/topic tagger**: taxonomy assignment

### Assessment Editor (`/cms/assessments/:id`)
- **Question builder**: multiple question types with options
- **Settings panel**: time limit, max attempts, pass score, pool size, shuffle
- **Question import**: bulk question upload

## Navigation Menu

```
📊 Dashboard           → /cms
📦 Products            → /cms/products
📂 Modules             → /cms/modules
📄 Units               → /cms/units
🛤️ Paths               → /cms/paths
📝 Assessments         → /cms/assessments
🎮 SimStudio           → /cms/simstudio
🏅 Certifications      → /cms/certifications
🎖️ Badges              → /cms/badges
🖼️ Media Library       → /cms/media
🏷️ Taxonomy            → /cms/taxonomy
📋 Audit Trail         → /cms/audit-trail
📥 Studio Import       → /cms/studio-import
```
