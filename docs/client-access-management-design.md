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

> **CMS Content is the Source of Truth for all learning content.**

The CMS Console is where all training content is created and managed:
- **CMS Products** → The licensed software products (e.g., "Trading Platform", "Risk Dashboard")
- **CMS Modules** → Reusable learning modules that can be linked to products
- **CMS Learning Units** → Individual lessons (readings, videos, quizzes, simulations)
- **CMS Learning Paths** → Curated sequences of products/modules for structured learning

The legacy `courses` table exists for backward compatibility but is **not** the source of truth for client-accessible content.

### 2.4 Learner Portal Content Display

The Learner Portal displays content in two classifications:

| Tab/Section | Source | Description | Client Access |
|-------------|--------|-------------|---------------|
| **Products** | CMS Products | Official product training (source of truth) | Licensed products only |
| **Courses** | Legacy courses table | Supplementary/internal courses | Internal users only |

**Content Hierarchy for Clients:**
```
Learner Portal (Client View)
│
├── My Learning (Dashboard)
│   └── Shows enrolled CMS Products and progress
│
├── Catalog
│   └── Shows only CMS Products their org has licensed
│
├── Learning Paths
│   └── Shows paths where ALL products are licensed
│
└── Simulations
    └── Shows simulations linked to licensed products
```

**Content Hierarchy for Internal Users:**
```
Learner Portal (Internal View)
│
├── Products Tab
│   └── All CMS Products (source of truth)
│
├── Courses Tab
│   └── Legacy courses (supplementary)
│
├── Learning Paths
│   └── All learning paths
│
└── Full catalog access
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

### 3.2 Content Source Inconsistency (CRITICAL FINDING)

**The current learner portal uses TWO different content sources inconsistently:**

| Page | API Endpoint | Content Source | Problem |
|------|-------------|----------------|---------|
| Catalog | `/api/catalog` + `/api/learner/cms-products` | Both legacy courses AND CMS Products | Mixed sources with filter tabs |
| Dashboard | `/api/learner/courses` | Legacy `courses` table only | Does NOT show CMS Products |
| My Learning | `/api/learner/courses` | Legacy `courses` table only | Does NOT show CMS Products |
| Course Viewer | `/api/courses/:id` | Legacy `courses` table | Does NOT support CMS Products |

**Current Catalog Implementation (catalog.tsx lines 78-89):**
```typescript
// Fetches from TWO sources
const { data: courses } = useQuery({ queryKey: ["/api/catalog"] });          // Legacy courses
const { data: cmsProducts } = useQuery({ queryKey: ["/api/learner/cms-products"] }); // CMS Products

// Has filter for contentType: "all" | "courses" | "cms"
```

**Impact:**
1. Learners see CMS Products in Catalog but cannot track them in Dashboard/My Learning
2. Client licensing cannot be enforced consistently
3. Progress tracking only works for legacy courses
4. No unified learning experience

### 3.3 Resolution Strategy

**Option A: CMS Products as Source of Truth (RECOMMENDED)**

Migrate entirely to CMS Products for all learner-facing content:
- Replace `/api/learner/courses` with `/api/learner/enrolled-products`
- Update Dashboard to show CMS Product progress
- Update My Learning to show CMS Product enrollments
- Deprecate legacy courses for external clients

**Option B: Unified Content Layer**

Create an abstraction layer that treats both sources uniformly:
- Create `LearningContent` unified type
- Single API that merges both sources
- Progress tracking for both types
- More complex but backward compatible

**Decision Required:** Which approach should be implemented?

### 3.4 Identified Gaps

| Gap | Impact |
|-----|--------|
| Two content sources shown to learners | Inconsistent experience, can't enforce licensing |
| No user-to-organization link | Cannot scope users to specific clients |
| No product licensing model | Cannot restrict content by license |
| No client admin role | Clients cannot self-manage users |
| No organization-scoped dashboards | No visibility for client admins |
| No seat-based licensing | Cannot limit users per license |
| No CMS Product enrollment/progress | Dashboard only tracks legacy courses |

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

### Phase 1: Foundation (Week 1-2)
- [ ] Create database tables
- [ ] Add organization_id to users
- [ ] Build client organization CRUD
- [ ] Build license management CRUD

### Phase 2: Access Control (Week 2-3)
- [ ] Implement content filtering middleware
- [ ] Update catalog queries
- [ ] Add seat limit enforcement
- [ ] Update enrollment logic

### Phase 3: Client Admin Dashboard (Week 3-4)
- [ ] Client admin role and routing
- [ ] User management interface
- [ ] Progress tracking views
- [ ] Basic reports

### Phase 4: Super Admin Features (Week 4-5)
- [ ] Client management interface
- [ ] License management interface
- [ ] Expiry alerts
- [ ] Cross-client analytics

### Phase 5: Polish & Testing (Week 5-6)
- [ ] End-to-end testing
- [ ] Security audit
- [ ] Performance optimization
- [ ] Documentation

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
