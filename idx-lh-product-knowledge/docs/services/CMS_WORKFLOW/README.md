# Service: CMS_WORKFLOW

## Module
`server/modules/cms-workflow.ts`

## Purpose
Content workflow, collaboration, and governance — audit logging, CMS role management, content assignments, review comments, scheduling, and workflow event tracking.

## Endpoints (~21)

### Audit & Events
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/audit-logs` | Paginated audit log (filterable by entity, action, user) |
| GET | `/api/cms/workflow-events` | List workflow transition events |

### CMS Roles
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/roles` | List all CMS roles |
| POST | `/api/cms/roles/seed` | Seed default roles |
| GET | `/api/cms/users` | List CMS users |
| GET | `/api/cms/users/:userId/roles` | Get user's CMS roles |
| POST | `/api/cms/users/:userId/roles` | Assign CMS role to user |
| DELETE | `/api/cms/users/:userId/roles/:roleId` | Remove CMS role from user |
| GET | `/api/admin/content-roles` | Admin view of all content role assignments |

### Assignments
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/assignments` | List all content assignments |
| GET | `/api/cms/my-assignments` | Get current user's assignments |
| POST | `/api/cms/assignments` | Create assignment (assign content to author/reviewer) |
| PATCH | `/api/cms/assignments/:id` | Update assignment status |

### Comments
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/comments/:entityType/:entityId` | Get comments on entity |
| POST | `/api/cms/comments` | Add comment to entity |
| PATCH | `/api/cms/comments/:commentId/resolve` | Resolve/unresolve comment thread |
| GET | `/api/cms/comments/:entityType/:entityId/count` | Comment count for entity |

### Scheduling
| Method | Path | Description |
|--------|------|-------------|
| PATCH | `/api/cms/:entityType/:entityId/schedule` | Schedule publish/archive for entity |

## Auth
CMS author/admin/reviewer roles via `requireSystemRole`.

## Dependencies
- Tables: `cms_audit_logs`, `cms_workflow_events`, `cms_roles`, `cms_user_roles`, `cms_assignments`, `cms_comments`
- `audit.ts` — shared audit logging utility

## Key Concepts
- Audit logs track all CMS mutations (create, update, delete, status change)
- Assignments route content through review pipelines
- Comments enable inline review collaboration with resolve/unresolve
- Scheduling allows future publish/archive dates
