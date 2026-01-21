# LearnHub LMS - Role Entitlements Matrix

This document defines the access control matrix for all system roles in LearnHub LMS.

## System Roles Overview

| Role | Description | User Type |
|------|-------------|-----------|
| **admin** | Super Administrator | Internal employee with full system access |
| **bu_admin** | Business Unit Administrator | Internal employee managing a specific Business Unit |
| **author** | Content Author | Internal employee creating learning content |
| **instructor** | Instructor | Internal/external user delivering training |
| **learner** | Learner | Internal employee taking courses |
| **client_admin** | Client Administrator | External client managing their organization's learners |
| **client_learner** | Client Learner | External client taking courses |

---

## Console Access Matrix

| Role | Learner Portal | Instructor Console | Admin Console | CMS Console | Client Dashboard |
|------|:--------------:|:------------------:|:-------------:|:-----------:|:----------------:|
| **admin** | Yes | Yes | Yes | Yes | No |
| **bu_admin** | Yes | No | Yes | Yes | No |
| **author** | Yes | No | No | Yes | No |
| **instructor** | Yes | Yes | No | No | No |
| **learner** | Yes | No | No | No | No |
| **client_admin** | Yes | No | No | No | Yes |
| **client_learner** | Yes | No | No | No | No |

---

## Data Scope & Permissions Matrix

| Role | Data Scope | Manage Orgs | Manage BUs | Manage System Roles | Manage Users | View Audit Logs | Manage All Products | Publish Content |
|------|:----------:|:-----------:|:----------:|:-------------------:|:------------:|:---------------:|:-------------------:|:---------------:|
| **admin** | Global | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| **bu_admin** | BU | No | No | No | Yes | No | No | Yes |
| **author** | BU | No | No | No | No | No | No | No |
| **instructor** | Own | No | No | No | No | No | No | No |
| **learner** | Own | No | No | No | No | No | No | No |
| **client_admin** | Own | No | No | No | Yes | No | No | No |
| **client_learner** | Own | No | No | No | No | No | No | No |

### Data Scope Definitions

| Scope | Description |
|-------|-------------|
| **Global** | Access to all data across all Business Units and Organizations |
| **BU** | Access limited to data within the user's assigned Business Unit |
| **Own** | Access limited to user's own data and assigned content roles only |

---

## Admin Menu Entitlements Matrix

| Menu Item | admin | bu_admin | author | instructor | learner | client_admin | client_learner |
|-----------|:-----:|:--------:|:------:|:----------:|:-------:|:------------:|:--------------:|
| Dashboard | Yes | Yes | - | - | - | - | - |
| Users | Yes | Yes | - | - | - | - | - |
| Bulk Import | Yes | - | - | - | - | - | - |
| System Roles | Yes | - | - | - | - | - | - |
| Content Roles | Yes | Yes | - | - | - | - | - |
| Organizations | Yes | - | - | - | - | - | - |
| Business Units | Yes | - | - | - | - | - | - |
| User Org Assignments | Yes | - | - | - | - | - | - |
| Cohorts | Yes | Yes | - | - | - | - | - |
| Courses | Yes | Yes | - | - | - | - | - |
| Enrollments | Yes | Yes | - | - | - | - | - |
| Certificates | Yes | Yes | - | - | - | - | - |
| Audit Logs | Yes | - | - | - | - | - | - |
| Analytics | Yes | Yes | - | - | - | - | - |
| Settings | Yes | Yes | - | - | - | - | - |

---

## CMS Menu Entitlements Matrix

| Menu Item | admin | bu_admin | author | instructor | learner | client_admin | client_learner |
|-----------|:-----:|:--------:|:------:|:----------:|:-------:|:------------:|:--------------:|
| Dashboard | Yes | Yes | Yes | - | - | - | - |
| Products | Yes | Yes | Yes | - | - | - | - |
| Modules | Yes | Yes | Yes | - | - | - | - |
| Learning Units | Yes | Yes | Yes | - | - | - | - |
| Learning Paths | Yes | Yes | Yes | - | - | - | - |
| Assessments | Yes | Yes | Yes | - | - | - | - |
| Certifications | Yes | Yes | - | - | - | - | - |
| Badges | Yes | Yes | - | - | - | - | - |
| Media Library | Yes | Yes | Yes | - | - | - | - |
| Simulations | Yes | Yes | Yes | - | - | - | - |
| Taxonomy | Yes | - | - | - | - | - | - |
| Analytics | Yes | Yes | - | - | - | - | - |

---

## Instructor Menu Entitlements Matrix

| Menu Item | admin | bu_admin | author | instructor | learner | client_admin | client_learner |
|-----------|:-----:|:--------:|:------:|:----------:|:-------:|:------------:|:--------------:|
| Dashboard | Yes | - | - | Yes | - | - | - |
| Cohorts | Yes | - | - | Yes | - | - | - |
| Progress | Yes | - | - | Yes | - | - | - |
| Grading | Yes | - | - | Yes | - | - | - |
| Announcements | Yes | - | - | Yes | - | - | - |
| Insights | Yes | - | - | Yes | - | - | - |
| Settings | Yes | - | - | Yes | - | - | - |

---

## Learner Menu Entitlements Matrix

| Menu Item | admin | bu_admin | author | instructor | learner | client_admin | client_learner |
|-----------|:-----:|:--------:|:------:|:----------:|:-------:|:------------:|:--------------:|
| Dashboard | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| My Learning | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Catalog | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Learning Paths | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Forums | Yes | Yes | Yes | Yes | Yes | Yes | - |
| Search | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Saved | Yes | Yes | Yes | Yes | Yes | Yes | - |
| History | Yes | Yes | Yes | Yes | Yes | Yes | - |
| Certificates | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Settings | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Help | Yes | Yes | Yes | Yes | Yes | Yes | Yes |

---

## Multi-Role Aggregation

When a user has multiple system roles, their entitlements are aggregated using the following rules:

1. **Console Access**: Union of all consoles from each role
2. **Menu Access**: Union of all menu items from each role
3. **Data Scope**: Most permissive scope wins (Global > BU > Own > None)
4. **Capabilities**: OR logic - if any role grants a capability, user has it

### Example: User with both `bu_admin` and `instructor` roles

| Aspect | bu_admin | instructor | Combined |
|--------|----------|------------|----------|
| Consoles | Learner, Admin, CMS | Learner, Instructor | Learner, Instructor, Admin, CMS |
| Data Scope | BU | Own | BU (most permissive) |
| Can Manage Users | Yes | No | Yes |
| Admin Menus | Dashboard, Users, etc. | None | Dashboard, Users, etc. |
| Instructor Menus | None | All | All |

---

## Role Comparison Summary

### Internal Employees

| Capability | admin | bu_admin | author | instructor | learner |
|------------|:-----:|:--------:|:------:|:----------:|:-------:|
| View all organization data | Yes | No | No | No | No |
| Manage users in their BU | Yes | Yes | No | No | No |
| Create/edit learning content | Yes | Yes | Yes | No | No |
| Publish content | Yes | Yes | No | No | No |
| Teach cohorts | Yes | No | No | Yes | No |
| Take courses | Yes | Yes | Yes | Yes | Yes |

### External Clients

| Capability | client_admin | client_learner |
|------------|:------------:|:--------------:|
| Manage their organization's learners | Yes | No |
| View learning analytics | Yes | No |
| Take assigned courses | Yes | Yes |
| Access forums | Yes | No |

---

## Implementation Reference

The entitlements system is implemented in `shared/entitlements.ts` with the following key functions:

- `getRoleEntitlements(role)` - Get entitlements for a single role
- `aggregateEntitlements(roles[])` - Combine entitlements for multi-role users
- `hasConsoleAccess(entitlements, console)` - Check console access
- `hasAdminMenuAccess(entitlements, menu)` - Check admin menu access
- `hasCMSMenuAccess(entitlements, menu)` - Check CMS menu access
- `hasInstructorMenuAccess(entitlements, menu)` - Check instructor menu access
- `hasLearnerMenuAccess(entitlements, menu)` - Check learner menu access
