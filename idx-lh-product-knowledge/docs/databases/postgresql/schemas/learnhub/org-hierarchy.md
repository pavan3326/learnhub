# Org Hierarchy Schema — 8 Tables

## Tables

| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `organizations` | Client organizations | admin |
| `business_units` | Business unit subdivision | admin |
| `user_org_assignments` | User ↔ Org/BU mapping | admin |
| `user_system_roles` | System role assignments | admin |
| `product_content_roles` | CMS role assignments | admin |
| `client_organizations` | Client org definitions | admin |
| `client_product_licenses` | Client product licenses | admin |
| `client_users` | Client user accounts | admin |

## Hierarchy

```
organizations
  └── business_units
        └── user_org_assignments → users

client_organizations
  ├── client_product_licenses → cms_products
  └── client_users → users
```

## System Roles

- `user_system_roles`: assigns platform-wide roles (`super_admin`, `org_admin`, `instructor`, `learner`)
- `product_content_roles`: assigns per-product CMS roles (`author`, `reviewer`, `publisher`)

## Client Access Model

- `client_organizations`: external client orgs with license tiers
- `client_product_licenses`: which products a client org can access, with seat count
- `client_users`: maps users to client orgs for access scoping
- See `docs/client-access-management-design.md` for full design
