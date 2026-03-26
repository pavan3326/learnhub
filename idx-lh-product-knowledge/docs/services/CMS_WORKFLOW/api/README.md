# CMS_WORKFLOW — API Reference

> **Module:** `server/modules/cms-workflow.ts` | **Endpoints:** 17

## Audit & Events

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/audit-logs` | Paginated CMS audit log |
| GET | `/api/cms/workflow-events` | Workflow transition events |

## CMS Roles

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/roles` | List CMS roles |
| POST | `/api/cms/roles/seed` | Seed default roles |
| GET | `/api/cms/users` | List CMS users |
| GET | `/api/cms/users/:userId/roles` | User CMS roles |
| POST | `/api/cms/users/:userId/roles` | Assign CMS role |
| DELETE | `/api/cms/users/:userId/roles/:roleId` | Revoke CMS role |
| GET | `/api/admin/content-roles` | Admin view of content roles |

## Assignments

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/assignments` | All content assignments |
| GET | `/api/cms/my-assignments` | Current user's assignments |
| POST | `/api/cms/assignments` | Create assignment |
| PATCH | `/api/cms/assignments/:id` | Update assignment status |

## Comments

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/comments/:entityType/:entityId` | Comments on entity |
| POST | `/api/cms/comments` | Add comment |
| PATCH | `/api/cms/comments/:commentId/resolve` | Resolve/unresolve |
| GET | `/api/cms/comments/:entityType/:entityId/count` | Comment count |

## Scheduling

| Method | Path | Purpose |
|--------|------|---------|
| PATCH | `/api/cms/:entityType/:entityId/schedule` | Schedule publish/archive |
