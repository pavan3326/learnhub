# CMS_CONTENT — API Reference

> **Module:** `server/modules/cms-content.ts`
> **Total Endpoints:** ~60
> **Auth:** Mixed (public read + author write)

## Products

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/cms/stats` | CMS dashboard stats | No |
| GET | `/api/cms/products` | List products | Yes |
| GET | `/api/cms/products/:id` | Product detail | No |
| POST | `/api/cms/products` | Create product | Yes |
| PUT | `/api/cms/products/:id` | Update product | Yes |
| DELETE | `/api/cms/products/:id` | Delete product | Yes |
| POST | `/api/cms/products/:id/status` | Change status | Yes |
| GET | `/api/cms/products/:productId/workflow-capabilities` | Workflow caps | Yes |
| GET | `/api/cms/products/:productId/workflow-transitions` | Transitions | Yes |
| POST | `/api/cms/products/:productId/quick-publish` | Quick publish | Yes |

## Product ↔ Module Links

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/products/:productId/modules` | List modules |
| POST | `/api/cms/products/:productId/modules` | Add module |
| DELETE | `/api/cms/products/:productId/modules/:moduleId` | Remove module |
| PUT | `/api/cms/products/:productId/modules/reorder` | Reorder |

## Product ↔ Path Links

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/products/:productId/paths` | List paths |
| POST | `/api/cms/products/:productId/paths` | Add path |
| DELETE | `/api/cms/products/:productId/paths/:pathId` | Remove path |
| PUT | `/api/cms/products/:productId/paths/reorder` | Reorder |

## Modules

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/modules` | List modules |
| GET | `/api/cms/modules/:id` | Module detail |
| POST | `/api/cms/modules` | Create module |
| PUT | `/api/cms/modules/:id` | Update module |
| DELETE | `/api/cms/modules/:id` | Delete module |
| POST | `/api/cms/modules/:id/status` | Change status |

## Module ↔ Unit Links

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/modules/:moduleId/units` | List units |
| POST | `/api/cms/modules/:moduleId/units` | Add unit |
| DELETE | `/api/cms/modules/:moduleId/units/:unitId` | Remove unit |
| PUT | `/api/cms/modules/:moduleId/units/reorder` | Reorder |

## Learning Units

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/units` | List units |
| GET | `/api/cms/units/:id` | Unit detail |
| POST | `/api/cms/units` | Create unit |
| PUT | `/api/cms/units/:id` | Update unit |
| PATCH | `/api/cms/units/:id` | Patch unit |
| DELETE | `/api/cms/units/:id` | Delete unit |
| POST | `/api/cms/units/:id/status` | Change status |
| GET | `/api/cms/units/:unitId/used-in` | Where unit is used |

## Unit ↔ Block Content

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/units/:unitId/blocks` | List blocks |
| POST | `/api/cms/units/:unitId/blocks` | Add block |
| PUT | `/api/cms/blocks/:id` | Update block |
| DELETE | `/api/cms/blocks/:id` | Delete block |

## Unit ↔ Assessment Links

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/units/:unitId/assessments` | List assessments |
| POST | `/api/cms/units/:unitId/assessments` | Link assessment |
| DELETE | `/api/cms/units/:unitId/assessments/:assessmentId` | Unlink |

## Taxonomy Links

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/products/:productId/topics` | Product topics |
| POST | `/api/cms/products/:productId/topics` | Add topic |
| DELETE | `/api/cms/products/:productId/topics/:topicId` | Remove topic |
| GET | `/api/cms/products/:productId/personas` | Personas |
| POST | `/api/cms/products/:productId/personas` | Add persona |
| DELETE | `/api/cms/products/:productId/personas/:personaId` | Remove |
| GET | `/api/cms/units/:unitId/skills` | Unit skills |
| POST | `/api/cms/units/:unitId/skills` | Add skill |
| DELETE | `/api/cms/units/:unitId/skills/:skillId` | Remove skill |
| GET | `/api/cms/units/:unitId/topics` | Unit topics |
| POST | `/api/cms/units/:unitId/topics` | Add topic |
| DELETE | `/api/cms/units/:unitId/topics/:topicId` | Remove topic |
| GET | `/api/cms/units/:unitId/prerequisites` | Prerequisites |
| POST | `/api/cms/units/:unitId/prerequisites` | Add prereq |
| DELETE | `/api/cms/units/:unitId/prerequisites/:prerequisiteUnitId` | Remove |

## Duration Computation

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/units/:unitId/compute-duration` | Calc unit |
| POST | `/api/cms/units/:unitId/apply-duration` | Apply unit |
| GET | `/api/cms/modules/:moduleId/compute-duration` | Calc module |
| POST | `/api/cms/modules/:moduleId/apply-duration` | Apply module |
| GET | `/api/cms/products/:productId/compute-duration` | Calc product |
| POST | `/api/cms/products/:productId/apply-duration` | Apply product |
