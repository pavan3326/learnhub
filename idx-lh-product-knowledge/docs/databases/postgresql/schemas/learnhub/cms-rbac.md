# CMS RBAC Schema — 5 Tables

## Tables

| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `cms_roles` | CMS role definitions | admin |
| `cms_role_permissions` | Permission matrix | admin |
| `cms_user_roles` | User ↔ CMS Role | admin |
| `cms_content_assignments` | Content review assignments | cms-workflow |
| `cms_review_comments` | Review comments on content | cms-workflow |

## Role Model

```
cms_roles (e.g., author, reviewer, publisher)
  ├── cms_role_permissions (resource × action matrix)
  └── cms_user_roles → users
```

## Permissions

- Defined as `resource` + `action` pairs
- Resources: `product`, `module`, `unit`, `assessment`, `badge`, `certification`, `media`
- Actions: `create`, `read`, `update`, `delete`, `publish`, `review`

## Content Workflow

```
cms_content_assignments
  ├── assignee_id → users.id
  ├── content_type: product | module | unit
  ├── content_id: integer
  └── status: pending | in_review | approved | rejected

cms_review_comments
  ├── assignment_id → cms_content_assignments.id
  ├── author_id → users.id
  ├── comment: text
  └── created_at: timestamp
```

## Access Evaluation

1. Check `user_system_roles` for platform-wide admin access
2. Check `product_content_roles` for per-product CMS access
3. Check `cms_user_roles` → `cms_role_permissions` for granular RBAC
4. Content assignment creates review workflow with comment thread
