# CMS_WORKFLOW — Architecture

## Module Identity
- **File:** `server/modules/cms-workflow.ts`
- **Role:** Content workflow, collaboration, and governance

## Dependencies
- `audit.ts` — shared audit logging utility

## Database Tables
`cms_audit_logs`, `cms_workflow_events`, `cms_roles`, `cms_user_roles`, `cms_assignments`, `cms_comments`

## Key Concepts
- Audit logs track all CMS mutations (create, update, delete, status change)
- Assignments route content through review pipelines
- Comments enable inline review collaboration with resolve/unresolve
- Scheduling allows future publish/archive dates
- CMS roles: owner, approver, publisher, author, editor, reviewer, viewer
