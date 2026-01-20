# Client Access Management System - Design Document

**Version:** 1.0  
**Date:** January 2026  
**Status:** Draft - Pending Approval  

---

## 1. Executive Summary

This document outlines the design for a comprehensive client access management system within LearnHub LMS. The system enables controlled access to product training content based on client licensing agreements, ensuring that external clients (banks, brokers, wealth management firms) can only access training for products they have licensed.

---

## 2. Business Context

### 2.1 Use Case

LearnHub serves as a training platform for:
- **Internal Resources**: Employees learning about products they work on or other organizational products
- **External Clients**: Licensed customers learning to use purchased products

### 2.2 Business Requirements

1. Clients must only access training content for products they have licensed
2. Each client organization manages their own users independently
3. Super admins maintain full control over client creation and licensing
4. Usage tracking for compliance and billing purposes
5. Clear separation of data between client organizations

### 2.3 Content Source of Truth

**CRITICAL ARCHITECTURAL PRINCIPLE:**

> **CMS Console is the ONLY source of truth for ALL learning content.**

There is NO separate content source. All content is created and managed in the CMS Console:

| Content Type | Created By | Description |
|--------------|------------|-------------|
| **CMS Products** | Product Owners | Training for licensed software products |
| **CMS Modules** | Authors (Product/HR) | Reusable learning modules linked to products |
| **CMS Learning Units** | Authors | Individual lessons (readings, videos, quizzes, simulations) |
| **CMS Learning Paths** | Authors | Curated sequences for structured learning journeys |

**Content Creators:**
- **Product Owners** → Create product-specific training for their products
- **HR Team** → Create general courses (onboarding, compliance, soft skills)
- **All authors work in CMS Console** → Centralized content management

**Legacy `courses` table:** This table should be deprecated for learner-facing content. The learner portal should ONLY display CMS content.

### 2.4 Categorization via CMS Taxonomy

**CRITICAL:** Categories are NOT hardcoded. All categorization comes from CMS Taxonomy.

**Existing CMS Taxonomy Tables:**
```
CMS Taxonomy (Source of Categories)
│
├── cms_topics          → Subject areas (e.g., "Trading", "Risk Management", "Compliance")
├── cms_skills          → Competencies (e.g., "Order Entry", "Report Analysis")
├── cms_skill_categories→ Skill groupings
└── cms_role_personas   → Target audiences (e.g., "Trader", "Risk Analyst", "Manager")
```

**Taxonomy Linking (Already in Schema):**
```
Content ←→ Taxonomy Links
│
├── cms_product_topics  → Products tagged with Topics
├── cms_product_personas→ Products tagged with Personas
├── cms_unit_topics     → Learning Units tagged with Topics
└── cms_unit_skills     → Learning Units tagged with Skills
```

**How Authors Categorize Content:**
1. Create content (Product, Module, Unit) in CMS Console
2. Tag content with relevant Topics (from cms_topics)
3. Tag content with relevant Skills (from cms_skills)
4. Assign target Personas (from cms_role_personas)
5. Learner portal displays content filtered by these taxonomy tags

**Current Problem (To Be Fixed):**
- Legacy courses use hardcoded `category` field (not from CMS taxonomy)
- CMS Products use `complianceCategory` field (also hardcoded)
- Catalog filter shows Topics/Skills but primary "Category" dropdown uses hardcoded values

**Required Fix:**
- Remove hardcoded category dropdowns
- Use Topics as primary categorization
- Filter catalog by Topics, Skills, and Personas from CMS taxonomy

### 2.5 Learner Portal Content Display

The Learner Portal displays ONLY CMS content:

```
Learner Portal (All Users)
│
├── Dashboard
│   ├── Enrolled CMS Products with progress
│   ├── Learning Paths in progress
│   └── Upcoming deadlines
│
├── Catalog
│   ├── CMS Products (filtered by Topics/Skills from taxonomy)
│   ├── Learning Paths
│   └── Filtered by: Topics, Skills, Personas, Difficulty
│
├── My Learning
│   ├── Enrolled Products
│   ├── Active Learning Paths
│   └── Progress tracking for Units
│
└── Access Control
    ├── Internal users → See all published CMS content
    └── External clients → See only licensed Products
```

---

## 3. Current State Analysis

### 3.1 Existing Architecture

| Component | Status | Notes |
|-----------|--------|-------|
| Multi-tenant CMS | Exists | `cmsTenants` table with `tenantId` on all CMS content |
| User Roles | Exists | learner, instructor, admin, demo |
| Enrollment System | Exists | Course-based enrollment with cohorts |
| CMS Products | Exists | Product catalog with modules and learning units |

### 3.2 Code Issues to Fix (Align to CMS-Only Architecture)

The current implementation does NOT align with the CMS-only architecture. Here are the issues:

**Issue 1: Learner Portal Uses Legacy Courses**

| Page | Current API | Problem | Required Fix |
|------|-------------|---------|--------------|
| Catalog | `/api/catalog` + `/api/learner/cms-products` | Shows both legacy AND CMS | Remove legacy, show CMS only |
| Dashboard | `/api/learner/courses` | Only shows legacy courses | Replace with CMS Products |
| My Learning | `/api/learner/courses` | Only shows legacy courses | Replace with CMS Products |
| Course Viewer | `/api/courses/:id` | Legacy course viewer | Create CMS Product viewer |

**Issue 2: Hardcoded Categories Instead of Taxonomy**

| Location | Current | Problem | Required Fix |
|----------|---------|---------|--------------|
| Catalog filter | Dropdown with `category` field | Uses legacy course categories | Replace with Topics from CMS |
| CMS Products | `complianceCategory` field | Hardcoded text field | Link to cms_topics instead |
| Course cards | Display `c.category` | Hardcoded categories | Display linked Topics/Skills |

**Issue 3: Missing CMS Product Enrollment System**

| Feature | Current State | Required |
|---------|---------------|----------|
| Product Enrollment | Does not exist | `cms_product_enrollments` table |
| Unit Progress | Partial (via progress table) | Full tracking per unit |
| Learning Path Progress | Exists (learningPathSubscriptions) | Keep and enhance |

### 3.3 Required Database Changes

**New Tables for CMS-Based Learning:**
```
cms_product_enrollments (NEW)
├── enrollment_id (PK, UUID)
├── user_id (FK to users)
├── product_id (FK to cms_products)
├── status (not_started, in_progress, completed)
├── progress (integer 0-100)
├── enrolled_at, started_at, completed_at
├── due_date
└── assigned_by (FK to users, for admin assignments)
```

**Deprecate (Do Not Use for Learners):**
```
courses           → Replace with cms_products
enrollments       → Replace with cms_product_enrollments
lessons           → Replace with cms_learning_units
modules           → Replace with cms_modules
```

### 3.4 Summary of Gaps

| Category | Gap | Impact | Priority |
|----------|-----|--------|----------|
| **Content** | Legacy courses in learner portal | Inconsistent experience | HIGH |
| **Content** | Hardcoded categories | Cannot manage in CMS | HIGH |
| **Enrollment** | No CMS Product enrollment | Can't track product progress | HIGH |
| **Access** | No user-to-organization link | Can't scope users to clients | HIGH |
| **Access** | No product licensing model | Can't restrict by license | HIGH |
| **Access** | No client admin role | Clients can't self-manage | MEDIUM |
| **Access** | No seat-based licensing | Can't limit users per license | MEDIUM |

---

## 4. Proposed Solution

### 4.1 Organizational Hierarchy

```
LearnHub Platform
│
├── Super Admin (Your Organization)
│   ├── Manages all client organizations
│   ├── Controls product licensing
│   └── Has global visibility
│
└── Client Organizations (External Customers)
    ├── Organization Profile
    │   ├── Name, Logo, Contract Details
    │   └── License Terms
    │
    ├── Product Licenses
    │   ├── Licensed Products List
    │   ├── Seat Limits
    │   └── Validity Periods
    │
    └── Organization Users
        ├── Client Admin
        │   └── Manages org users, views progress
        ├── Client Instructor (Optional)
        │   └── Tracks learner progress
        └── Client Learners
            └── Takes training on licensed products
```

### 4.2 User Role Matrix

| Role | Scope | User Management | Content Access | Analytics | License Management |
|------|-------|-----------------|----------------|-----------|-------------------|
| Super Admin | Global | All users | All content | All orgs | Full control |
| Admin | Internal | Internal users | All content | Internal | View only |
| Client Admin | Own org | Own org users | Licensed only | Own org | View usage |
| Client Instructor | Own org | None | Licensed only | Own org | None |
| Client Learner | Own org | None | Licensed only | Self only | None |
| Instructor | Internal | None | All content | Assigned | None |
| Learner | Internal | None | Assigned | Self only | None |

---

## 5. Data Model Design

### 5.1 New Tables

#### 5.1.1 Client Organizations

```
Table: client_organizations
├── organization_id (PK, UUID)
├── name (VARCHAR) - "Acme Bank"
├── slug (VARCHAR, unique) - "acme-bank"
├── logo_url (TEXT)
├── industry (VARCHAR) - "Banking", "Wealth Management", "Brokerage"
├── contract_start_date (DATE)
├── contract_end_date (DATE)
├── status (ENUM) - "active", "suspended", "expired"
├── primary_contact_email (VARCHAR)
├── primary_contact_name (VARCHAR)
├── billing_email (VARCHAR)
├── notes (TEXT)
├── created_at (TIMESTAMP)
├── updated_at (TIMESTAMP)
└── created_by (UUID, FK to users)
```

#### 5.1.2 Product Licenses

```
Table: client_product_licenses
├── license_id (PK, UUID)
├── organization_id (FK to client_organizations)
├── product_id (FK to cms_products)
├── license_type (ENUM) - "full", "trial", "limited"
├── seat_limit (INTEGER) - NULL for unlimited
├── seats_used (INTEGER) - Current active users
├── start_date (DATE)
├── expiry_date (DATE)
├── auto_renew (BOOLEAN)
├── status (ENUM) - "active", "expired", "suspended"
├── notes (TEXT)
├── created_at (TIMESTAMP)
├── updated_at (TIMESTAMP)
└── created_by (UUID, FK to users)
```

#### 5.1.3 Organization Users

```
Table: organization_users
├── id (PK, UUID)
├── user_id (FK to users, unique)
├── organization_id (FK to client_organizations)
├── org_role (ENUM) - "client_admin", "client_instructor", "client_learner"
├── is_primary_admin (BOOLEAN) - First admin created
├── invited_by (UUID, FK to users)
├── invited_at (TIMESTAMP)
├── joined_at (TIMESTAMP)
├── status (ENUM) - "active", "inactive", "pending"
├── created_at (TIMESTAMP)
└── updated_at (TIMESTAMP)
```

### 5.2 Schema Modifications

#### 5.2.1 Users Table Updates

Add optional organization link for backward compatibility:

```
ALTER TABLE users ADD COLUMN:
├── organization_id (UUID, FK to client_organizations, NULLABLE)
└── is_external (BOOLEAN, default false)
```

**Note:** Internal users have `organization_id = NULL` and `is_external = false`

---

## 6. Access Control Implementation

### 6.1 Content Visibility Rules

| Content Type | Rule |
|--------------|------|
| CMS Products | Visible if: (a) user is internal, OR (b) org has active license for product |
| CMS Modules | Visible if: parent product is accessible |
| Learning Units | Visible if: parent module is accessible |
| Learning Paths | Visible if: ALL products in path are licensed |
| Simulations | Visible if: linked unit's product is licensed |
| Assessments | Visible if: linked unit's product is licensed |

### 6.2 Content Access Query Pattern

```sql
-- For external client users:
SELECT p.* FROM cms_products p
JOIN client_product_licenses cpl ON cpl.product_id = p.product_id
JOIN organization_users ou ON ou.organization_id = cpl.organization_id
WHERE ou.user_id = :current_user_id
  AND cpl.status = 'active'
  AND cpl.start_date <= CURRENT_DATE
  AND (cpl.expiry_date IS NULL OR cpl.expiry_date >= CURRENT_DATE)
  AND p.status = 'published';
```

### 6.3 API Authorization Middleware

```
Request Flow:
1. Authenticate user (existing)
2. Check if user is external (organization_id not null)
3. If external:
   a. Verify organization is active
   b. Verify requested content is licensed
   c. Verify seat limits not exceeded
4. Return 403 if any check fails
```

---

## 7. User Workflows

### 7.1 Super Admin: Create New Client

```
Step 1: Navigate to Admin > Client Management > New Client
Step 2: Enter organization details
        - Name, Industry, Logo
        - Contract dates
        - Primary contact
Step 3: Assign product licenses
        - Select products
        - Set seat limits
        - Set validity period
Step 4: Create initial Client Admin user
        - Email, Name
        - Sends invitation email
Step 5: Review and confirm
```

### 7.2 Client Admin: Manage Users

```
Step 1: Login → Client Admin Dashboard
Step 2: Navigate to User Management
Step 3: View current users vs seat limits
Step 4: Create new user
        - Enter email, name
        - Assign role (learner/instructor)
        - System checks seat availability
Step 5: Assign training
        - Select from available (licensed) products
        - Set due dates
Step 6: Monitor progress
        - View completion rates
        - Export compliance reports
```

### 7.3 Client Learner: Access Training

```
Step 1: Receive invitation email
Step 2: Set password, complete profile
Step 3: Login → Learner Dashboard
        - Shows only licensed products
Step 4: Browse catalog
        - Sees only products their org has licensed
Step 5: Enroll in training
        - Self-enroll or admin-assigned
Step 6: Complete training
        - Certificates issued (org-branded optional)
```

---

## 8. Dashboard Requirements

### 8.1 Super Admin Dashboard Additions

| Section | Features |
|---------|----------|
| Client Overview | List all clients, status, license counts |
| License Management | Add/modify licenses, renewal alerts |
| Usage Analytics | Cross-client usage statistics |
| Expiry Alerts | Licenses expiring in 30/60/90 days |
| Seat Utilization | Per-client seat usage vs limits |

### 8.2 Client Admin Dashboard

| Section | Features |
|---------|----------|
| Organization Overview | Users count, active licenses, compliance rate |
| User Management | Create, edit, deactivate users |
| Training Progress | Completion rates by user/product |
| Compliance Reports | Overdue training, certifications |
| License Info | Products available, seats remaining |
| Export Center | PDF/CSV reports for audits |

### 8.3 Navigation Changes

```
Super Admin Navigation:
├── Dashboard
├── Client Management (NEW)
│   ├── All Clients
│   ├── Add Client
│   └── License Alerts
├── User Management
├── Content Management
└── Analytics

Client Admin Navigation:
├── Dashboard
├── My Organization
│   ├── Users
│   ├── Training Assignments
│   └── Compliance Reports
├── Progress Tracking
└── Support
```

---

## 9. Security Considerations

### 9.1 Data Isolation

- Client users can NEVER see data from other organizations
- All queries must include organization scope
- API endpoints must validate organization access
- Audit logs track all cross-organization access attempts

### 9.2 Session Management

- Client user sessions are organization-scoped
- Organization suspension immediately invalidates all sessions
- Password policies can be organization-specific

### 9.3 Audit Trail

Log all:
- Client creation/modification
- License changes
- User creation by client admins
- Access attempts to unlicensed content

---

## 10. Implementation Phases

### Phase 1: CMS-Only Learner Portal (Week 1-2)
**Goal:** Align learner portal to use ONLY CMS content

- [ ] Create `cms_product_enrollments` table for CMS Product progress tracking
- [ ] Create API endpoints for CMS Product enrollments (`/api/learner/product-enrollments`)
- [ ] Update Catalog to show ONLY CMS Products (remove legacy courses)
- [ ] Replace hardcoded category dropdown with Topics filter from CMS taxonomy
- [ ] Update Dashboard to show enrolled CMS Products (replace legacy courses)
- [ ] Update My Learning to show CMS Product enrollments
- [ ] Create CMS Product viewer page (replace course viewer)
- [ ] Update progress tracking to work with CMS Learning Units

### Phase 2: Client Organization Foundation (Week 2-3)
**Goal:** Create client organization and licensing infrastructure

- [ ] Create `client_organizations` table
- [ ] Create `client_product_licenses` table
- [ ] Create `organization_users` link table
- [ ] Add `organization_id` and `is_external` to users table
- [ ] Build client organization CRUD APIs
- [ ] Build product license management APIs
- [ ] Add new user roles: `client_admin`, `client_instructor`, `client_learner`

### Phase 3: Access Control Enforcement (Week 3-4)
**Goal:** Enforce product-based access control for clients

- [ ] Create access control middleware for organization scoping
- [ ] Filter CMS Products in catalog by client licenses
- [ ] Filter Learning Paths by licensed products
- [ ] Enforce seat limits on user creation
- [ ] Block access to unlicensed content (return 403)
- [ ] Add organization scope to all learner queries

### Phase 4: Client Admin Dashboard (Week 4-5)
**Goal:** Enable client self-management

- [ ] Create Client Admin portal with separate navigation
- [ ] User management interface (create/edit/deactivate within org)
- [ ] Training assignment interface (assign products to users)
- [ ] Progress tracking views (by user, by product)
- [ ] Compliance reports (overdue, completion rates)
- [ ] License usage dashboard (seats used vs available)

### Phase 5: Super Admin Client Management (Week 5-6)
**Goal:** Enable super admin to manage all clients

- [ ] Client list with status, license counts
- [ ] Create/edit client organization interface
- [ ] License management (add products, set seats, set expiry)
- [ ] Cross-client analytics dashboard
- [ ] License expiry alerts (30/60/90 days)
- [ ] Audit log viewer

### Phase 6: Polish & Testing (Week 6-7)
**Goal:** Ensure production readiness

- [ ] End-to-end testing of client access flows
- [ ] Security audit (data isolation, access control)
- [ ] Performance optimization (access check queries)
- [ ] Documentation update
- [ ] User acceptance testing

---

## 11. Open Questions

1. **Seat Licensing Model**: Should seats be per-product or organization-wide?
2. **User Provisioning**: Support SSO/SAML for enterprise clients?
3. **Branding**: Should client orgs have custom branding (logo, colors)?
4. **Sub-Organizations**: Do large clients need departments/teams within their org?
5. **Content Customization**: Can clients request custom content or just access standard products?
6. **API Access**: Do clients need API access for integration with their systems?

---

## 12. Success Metrics

| Metric | Target |
|--------|--------|
| Client onboarding time | < 30 minutes |
| License enforcement accuracy | 100% |
| Client admin task completion rate | > 95% |
| System response time | < 500ms for access checks |
| Audit log completeness | 100% of access events |

---

## 13. Appendix

### A. Glossary

| Term | Definition |
|------|------------|
| Super Admin | Your organization's platform administrator |
| Client Organization | External customer company (bank, broker, etc.) |
| Client Admin | Customer's designated administrator |
| Product License | Permission to access specific product training |
| Seat | One user allocation within a license |

### B. Related Documents

- LearnHub LMS Architecture (replit.md)
- CMS Content Model
- User Authentication Flow

---

**Document Status**: Ready for Review

**Next Steps**:
1. Review and approve design
2. Finalize open questions
3. Begin Phase 1 implementation

---

*End of Document*
