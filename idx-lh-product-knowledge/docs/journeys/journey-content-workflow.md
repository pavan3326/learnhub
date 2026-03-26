# Journey J16: Content Workflow & Publishing

## Overview

A CMS author takes content through the full publication lifecycle: drafting a product, requesting review, receiving reviewer comments, resolving feedback, gaining approval, and publishing. This journey covers the workflow state machine, content assignments, review comments, scheduled publishing, quick-publish, duration computation, and audit trail generation.

## Consoles Involved

| Console | Role |
|---------|------|
| **CMS Console** | All steps |

## Workflow State Machine

```
                    ┌─────────────┐
           ┌───────│   DRAFT     │◄──────────┐
           │       └──────┬──────┘           │
           │              │                  │
           │    Submit for Review        Unpublish
           │              │                  │
           │       ┌──────▼──────┐     ┌─────┴──────┐
           │       │  IN_REVIEW  │     │  PUBLISHED  │
           │       └──────┬──────┘     └─────▲──────┘
           │              │                  │
           │     Approve / Publish           │
           │              │                  │
           │              └──────────────────┘
           │
           │  Archive (from any state)
           │       ┌─────────────┐
           └──────►│  ARCHIVED   │
                   └──────┬──────┘
                          │
                     Restore to Draft
                          │
                   ┌──────▼──────┐
                   │   DRAFT     │
                   └─────────────┘
```

**Status Transitions:**
- `draft` → `in_review`, `published` (quick-publish), `archived`
- `in_review` → `draft` (reject/revise), `published` (approve), `archived`
- `published` → `draft` (unpublish), `archived`
- `archived` → `draft` (restore)

## Steps

### Step 1: Author Checks Capabilities

- **Actor:** CMS Author
- **Screen:** `/cms/products/:id`
- **API:** `GET /api/cms/products/:productId/workflow-capabilities`
- **Service:** `cms-workflow.ts`
- **Tables:** `product_content_roles`, `user_system_roles`
- **Response:**
```json
{
  "capabilities": {
    "canCreate": true,
    "canEdit": true,
    "canReview": false,
    "canApprove": false,
    "canPublish": false,
    "canDelete": false,
    "canAssignRoles": false,
    "roles": ["author"],
    "isAdmin": false
  },
  "quickPublishEnabled": false,
  "productId": "product_uuid"
}
```
- **Business Logic:** Capabilities are the union of all content roles the user holds on this product. Admins get all capabilities regardless.
- **Result:** UI shows/hides buttons based on capabilities

### Step 2: Author Views Available Transitions

- **Actor:** CMS Author
- **Screen:** `/cms/products/:id` → status badge dropdown
- **API:** `GET /api/cms/products/:productId/workflow-transitions`
- **Service:** `cms-workflow.ts`
- **Response:**
```json
{
  "currentStatus": "draft",
  "availableTransitions": [
    {
      "from": "draft",
      "to": "in_review",
      "requiredCapability": "canEdit",
      "label": "Submit for Review",
      "description": "Send content for peer review and approval"
    }
  ],
  "capabilities": { "canEdit": true },
  "quickPublishEnabled": false,
  "productId": "product_uuid"
}
```
- **Result:** Dropdown shows only transitions the user is permitted to make

### Step 3: Author Submits for Review

- **Actor:** CMS Author
- **Screen:** `/cms/products/:id` → "Submit for Review" button
- **API:** `POST /api/cms/products/:id/status`
- **Request Body:**
```json
{
  "status": "in_review",
  "notes": "Content complete, ready for peer review"
}
```
- **Service:** `cms-workflow.ts`
- **Business Logic:**
  - `validateStatusChange()` verifies transition is allowed
  - Returns 403 if user lacks capability for this transition
  - Creates audit log: `{ action: "status_change", details: { from: "draft", to: "in_review" } }`
- **Tables:** `cms_products`, `audit_logs`
- **Result:** Product status changes to `in_review`

### Step 4: Reviewer Creates Content Assignment

- **Actor:** Reviewer / Admin
- **Screen:** CMS workflow panel
- **API:** `POST /api/cms/assignments`
- **Request Body:**
```json
{
  "entityType": "product",
  "entityId": "product_uuid",
  "assigneeId": "reviewer_user_uuid",
  "assignmentType": "review",
  "priority": "high",
  "dueAt": "2025-07-15T00:00:00Z",
  "notes": "Please review all units for accuracy and completeness"
}
```
- **Service:** `cms-workflow.ts`
- **Tables:** `cms_content_assignments`
- **Assignment Statuses:** `pending`, `in_progress`, `completed`, `cancelled`
- **Result:** Review assignment created with due date and priority

### Step 5: Reviewer Adds Comments

- **Actor:** Reviewer
- **Screen:** `/cms/products/:id` or `/cms/units/:id/edit` → comment panel
- **API:** `POST /api/cms/comments`
- **Request Body:**
```json
{
  "entityType": "product",
  "entityId": "product_uuid",
  "blockId": null,
  "body": "The risk management section needs more concrete examples from APAC markets",
  "severity": "warning",
  "parentCommentId": null
}
```
- **Service:** `cms-workflow.ts`
- **Tables:** `cms_review_comments`
- **Auth:** Requires CMS permission `add_review_comments` or system role `admin|author`
- **Severity Levels:** `info` (suggestion), `warning` (should fix), `critical` (must fix)
- **Threading:** `parentCommentId` enables nested reply threads
- **Block-Level:** `blockId` targets comments to specific content blocks within a unit
- **Result:** Comment visible to author in review panel

### Step 6: Author Views & Replies to Comments

- **Actor:** CMS Author
- **Screen:** `/cms/products/:id` → comment panel
- **API:** `GET /api/cms/comments/product/product_uuid`
- **Service:** `cms-workflow.ts`
- **Tables:** `cms_review_comments`
- **Response includes:**
  - Author name, avatar, severity, body, timestamps
  - Resolution status (`isResolved`, `resolvedBy`, `resolvedAt`)
  - Nested replies via `parentCommentId`
- **Result:** Author sees all review comments organized by severity

### Step 7: Author Resolves Comments

- **Actor:** CMS Author
- **Screen:** Comment panel → "Resolve" button per comment
- **API:** `PATCH /api/cms/comments/:commentId/resolve`
- **Service:** `cms-workflow.ts`
- **Tables:** `cms_review_comments`
- **Auth:** Requires CMS permission `resolve_comments` or system role `admin|author`
- **Business Logic:** Sets `isResolved: true`, `resolvedBy: userId`, `resolvedAt: now()`
- **Result:** Comment marked as resolved; reviewer can verify

### Step 8: Reviewer Completes Assignment

- **Actor:** Reviewer
- **Screen:** CMS workflow panel → assignment card
- **API:** `PATCH /api/cms/assignments/:id`
- **Request Body:**
```json
{
  "status": "completed",
  "notes": "All comments addressed. Approved for publication."
}
```
- **Service:** `cms-workflow.ts`
- **Tables:** `cms_content_assignments`
- **Result:** Assignment closed; product eligible for publish transition

### Step 9: Publisher Publishes Content

- **Actor:** Publisher / Admin
- **Screen:** `/cms/products/:id` → "Publish" button
- **API:** `POST /api/cms/products/:id/status`
- **Request Body:**
```json
{
  "status": "published",
  "notes": "Reviewed and approved. Publishing for all learners."
}
```
- **Service:** `cms-workflow.ts`, `cms-content.ts`
- **Business Logic:**
  - Validates transition allowed (`in_review → published` or `draft → published` if quick-publish)
  - Creates audit log with from/to status
  - Sends "new content available" notification to all active learners
  - Sends email notification via email service
- **Tables:** `cms_products`, `audit_logs`, `notifications`
- **Result:** Product visible in learner catalog

### Step 10: Quick Publish (Bypass Review)

- **Actor:** Admin or Author with quick-publish privilege
- **Screen:** `/cms/products/:id` → "Quick Publish" button
- **API:** `POST /api/cms/products/:productId/quick-publish`
- **Service:** `cms-content.ts`
- **Business Logic:**
  - Validates product has required content (at least one module with units)
  - Validates all linked assessments have questions
  - Transitions directly `draft → published`
  - Available only when `quickPublishEnabled: true` (checked via workflow-capabilities)
- **Result:** Content published without formal review cycle

### Step 11: Schedule Publish/Unpublish

- **Actor:** CMS Author
- **Screen:** `/cms/products/:id` → scheduling panel
- **API:** `PATCH /api/cms/product/product_uuid/schedule`
- **Request Body:**
```json
{
  "scheduledPublishAt": "2025-07-01T00:00:00Z",
  "scheduledUnpublishAt": "2025-12-31T23:59:59Z"
}
```
- **Service:** `cms-workflow.ts`
- **Supported Entity Types:** `product`, `unit`, `path`
- **Note:** Dates are stored but require a scheduled job for automatic execution
- **Result:** Publish/unpublish dates configured for content lifecycle

### Step 12: Compute & Apply Duration

- **Actor:** CMS Author
- **Screen:** `/cms/products/:id` or `/cms/modules/:id` or `/cms/units/:id`
- **APIs:**
  - **Compute:** `GET /api/cms/products/:productId/compute-duration` → `{ estimatedMins: 240 }`
  - **Apply:** `POST /api/cms/products/:productId/apply-duration`
- **Available At:** Product, module, and unit levels
- **Business Logic:**
  - Aggregates durations from child entities (product ← modules ← units)
  - Units can have manually set durations or computed from block content
- **Result:** Duration automatically calculated and applied to metadata

### Step 13: View Audit Trail

- **Actor:** CMS Author / Admin
- **Screen:** `/cms/audit-trail`
- **API:** `GET /api/cms/audit-trail` or `GET /api/admin/audit-logs`
- **Query Params:** `actorId`, `entityType`, `action`, `severity`, `fromDate`, `toDate`, `limit`, `offset`
- **Service:** `cms-workflow.ts`, `admin.ts`
- **Tables:** `audit_logs`
- **Tracked Actions:** `create_product`, `update_product`, `status_change`, `create_module`, `create_unit`, `publish`, `archive`, `create_user`, `assign_role`, and more
- **Result:** Complete audit history of all content and administrative changes

## CMS Roles & Capabilities Matrix

| Capability | Owner | Approver | Publisher | Author | Editor | Reviewer | Viewer |
|------------|-------|----------|-----------|--------|--------|----------|--------|
| canCreate | ✅ | | | ✅ | | | |
| canEdit | ✅ | | | ✅ | ✅ | | |
| canReview | ✅ | ✅ | | | | ✅ | |
| canApprove | ✅ | ✅ | | | | | |
| canPublish | ✅ | | ✅ | | | | |
| canDelete | ✅ | | | | | | |
| canAssignRoles | ✅ | | | | | | |

## Sequence Diagram

```
Author       Reviewer      Publisher     Server          Database
  │             │              │            │               │
  │ POST /status (in_review)   │            │               │
  │ ──────────────────────────────────────►│ UPDATE status │
  │             │              │            │ ─────────────►│
  │             │              │            │ LOG audit     │
  │             │              │            │ ─────────────►│
  │             │              │            │               │
  │             │ POST /comments            │               │
  │             │ ─────────────────────────►│ INSERT comment│
  │             │              │            │ ─────────────►│
  │             │              │            │               │
  │ GET /comments              │            │               │
  │ ──────────────────────────────────────►│ SELECT comments│
  │ ◄──────────────────────────────────────│               │
  │             │              │            │               │
  │ PATCH /comments/:id/resolve│            │               │
  │ ──────────────────────────────────────►│ UPDATE comment│
  │             │              │            │ ─────────────►│
  │             │              │            │               │
  │             │              │ POST /status (published)   │
  │             │              │ ──────────►│ UPDATE status │
  │             │              │            │ ─────────────►│
  │             │              │            │ NOTIFY learners│
  │             │              │            │ ─────────────►│
```

## Tables Involved

| Table | Purpose |
|-------|---------|
| `cms_products` | Product status (draft, in_review, published, archived) |
| `cms_learning_units` | Unit status workflow |
| `cms_learning_paths` | Path status workflow |
| `product_content_roles` | User capabilities per product |
| `cms_roles` | Role definitions with permission sets |
| `cms_content_assignments` | Review/approval task assignments |
| `cms_review_comments` | Threaded review comments with severity |
| `audit_logs` | All workflow actions logged |
| `notifications` | New-content notifications to learners |
