# LearnHub — Admin Console User Guide

## Overview
The Admin Console is the centralized control center for managing your LearnHub platform. From here, administrators can manage organizational hierarchy, users, roles, enrollments, cohorts, content, reports, and system integrations — all through a modern, responsive interface.

---

## Getting Started

### Accessing the Admin Console
1. Log in with your administrator credentials
2. From the role selector in the top bar, select **Admin**
3. You'll land on the Admin Dashboard

### Sidebar Navigation
The left sidebar provides access to all admin features:

| Menu Item | Icon | Purpose |
|-----------|------|---------|
| **Dashboard** | Layout icon | Platform overview and quick actions |
| **Organizations** | Building icon | Manage organizational hierarchy |
| **Business Units** | Briefcase icon | Manage divisions within organizations |
| **Users** | User icon | User account management |
| **User Org Map** | People icon | Assign users to orgs, BUs, and products |
| **System Roles** | Shield icon | Manage console access permissions |
| **Content Roles** | Code icon | Manage CMS authoring permissions |
| **Cohorts** | People icon | Organize learners into groups |
| **Courses** | Folder icon | View and manage learning products |
| **Enrollments** | Graduation cap | Manage user enrollments |
| **Reports** | Chart icon | Analytics and data exports |
| **Audit Logs** | Document icon | Audit trail & access log |
| **Settings** | Gear icon | System configuration |

> **Note:** Menu items are filtered based on your entitlements. You'll only see the sections you have permission to access.

---

## Admin Dashboard

### Platform Metrics
Six KPI cards display real-time platform statistics:

| Metric | Description |
|--------|-------------|
| **Total Users** | Overall registered user count |
| **Active Users** | Users active in the last 30 days |
| **Products** | CMS learning products (shows published count) |
| **Enrollments** | Total enrollments across all products |
| **Completion** | Platform-wide completion percentage |
| **Overdue** | Enrollments past due date (flagged "Needs attention" or "On track") |

### Quick Actions
Four action buttons provide one-click access to common tasks:
- **Add User** → Opens the user creation form
- **Create Cohort** → Opens the cohort creation form
- **Manage Products** → Navigates to CMS Console
- **View Reports** → Navigates to Reports & Analytics

### System Health
Real-time status of platform services:
- **CMS Console** — Content management system status
- **Email Service** — Notification delivery status
- **Database** — Database connectivity status

Each service shows a color-coded badge:
- 🟢 **Healthy** — Operating normally
- 🟡 **Degraded** — Partial issues
- 🔴 **Down** — Service unavailable

Click **View Details** to navigate to the Integrations page for more information.

### Recent Alerts
- **Overdue Alert** — Amber warning card showing the count of overdue enrollments
- **CMS Products Overview** — Summary of total and published product counts
- **System Status** — Overall health confirmation

---

## Organizations

### Overview
Organizations represent the top-level entities in your hierarchy (e.g., companies, divisions). All users, business units, and assignments are mapped under organizations.

### Viewing Organizations
- The page displays a data table with all organizations
- **Search** by name using the search bar
- **Sortable columns:** Organization name, Status, Created date
- **Filterable:** Status (Active / Inactive)
- Click **Refresh** to reload the data

### Table Columns
| Column | Description |
|--------|-------------|
| **Organization** | Name and unique organization key |
| **Status** | Active (green badge) or Inactive (gray badge) |
| **Created** | Relative timestamp (e.g., "3 months ago") |
| **Actions** | Edit or Delete via dropdown menu |

### Creating an Organization
1. Click the **Add Organization** button
2. Fill in the form:
   - **Name** — Display name (required)
   - **Organization Key** — Unique lowercase identifier, e.g., `intellect-design` (required, only lowercase letters, numbers, hyphens, and underscores)
   - **Logo URL** — Optional URL to the organization's logo
   - **Active** — Toggle to control visibility (defaults to on)
3. Click **Create Organization**

### Editing an Organization
1. Click the **⋮** menu on any row → **Edit**
2. Modify the fields as needed
3. Click **Save Changes**

### Deleting an Organization
1. Click the **⋮** menu → **Delete**
2. Confirm the deletion in the alert dialog
> ⚠️ **Warning:** Deleting an organization will also remove its associated business units and user assignments. This cannot be undone.

---

## Business Units

### Overview
Business Units represent divisions or departments within an organization (e.g., "Wealth Management", "Core Banking").

### Viewing Business Units
- Data table with search, sort, and filter capabilities
- **Filter by Organization** — Dropdown to show BUs for a specific organization
- **Sortable columns:** Name, Organization, Status
- **Filterable:** Status (Active / Inactive)

### Table Columns
| Column | Description |
|--------|-------------|
| **Business Unit** | Name and unique BU key |
| **Organization** | Parent organization name |
| **Description** | Optional description of the unit |
| **Status** | Active or Inactive badge |
| **Actions** | Edit or Delete via dropdown |

### Creating a Business Unit
1. Click **Add Business Unit**
2. Fill in the form:
   - **Organization** — Select the parent organization (required)
   - **Name** — Display name (required)
   - **Business Unit Key** — Unique lowercase identifier (required)
   - **Description** — Optional description
   - **Active** — Toggle to control visibility
3. Click **Create Business Unit**

### Editing and Deleting
- **Edit:** Click **⋮** → **Edit**, modify fields, click **Save Changes**
- **Delete:** Click **⋮** → **Delete**, confirm in alert dialog
> ⚠️ Deletion is permanent and cannot be undone.

---

## User Management

### Overview
The Users page is your central hub for managing all platform accounts — creating users, editing profiles, resetting passwords, and controlling access.

### Table Columns
| Column | Description |
|--------|-------------|
| **User** | Avatar (with initials fallback), full name, and email |
| **Username** | Login username |
| **Role** | Color-coded badge — Blue (Learner), Purple (Instructor), Amber (Admin) |
| **Status** | Active (green) or Inactive (gray) |
| **Last Login** | Relative timestamp or "Never" |
| **Actions** | Dropdown with Edit, Reset Password, Deactivate |

### Creating a User
1. Click **Add User**
2. Fill in the form:
   - **Full Name** — User's display name (required)
   - **Email** — Must be unique (required)
   - **Username** — Minimum 3 characters (required)
   - **Password** — Minimum 6 characters (required)
   - **Role** — Learner, Instructor, or Admin
3. Click **Create User**

### Editing a User
1. Click **⋮** → **Edit User**
2. Update the name, email, or role
3. Click **Save Changes**

### Resetting a Password
1. Click **⋮** → **Reset Password**
2. Enter and confirm the new password (minimum 6 characters)
3. Click **Reset Password**

### Deactivating a User
1. Click **⋮** → **Deactivate**
2. Confirm the action in the alert dialog
> Deactivated users cannot log in but their data is preserved.

### Bulk User Import
1. Click **Bulk Import** to open the import page
2. **Download the CSV template** to see the required format
3. **Required Columns:** username, email, name, password
4. **Optional Columns:** org_key, bu_key, job_role, job_title
5. Drag and drop your CSV file (or click to browse, max 10 MB)
6. The system validates and previews your data:
   - ✅ **Valid** rows — Ready to import
   - ❌ **Errors** — Missing required fields, invalid emails, duplicates
   - ⚠️ **Warnings** — Unrecognized job roles
7. Review the preview table showing each row's status
8. Click **Import Users** to process valid rows
9. Results summary shows successes and failures

#### CSV Validation Rules
- Username, email, name, password are **required**
- Email must be a valid format
- Password must be at least 6 characters
- org_key must match an existing organization
- bu_key must match an existing business unit
- Duplicate usernames and emails within the file are flagged

---

## User Organization Map

### Overview
The User Org Map page maps users to organizations, business units, products, and job roles. This mapping controls data scoping and access throughout the platform.

### Filtering
Two dropdown filters at the top:
- **Filter by Organization** — Narrow to a specific org
- **Filter by User** — Narrow to a specific user

### Table Columns
| Column | Description |
|--------|-------------|
| **User** | Name and email; ⭐ gold star indicates primary assignment |
| **Organization** | Assigned organization name |
| **Business Unit** | Assigned BU name |
| **Product** | Assigned CMS product |
| **Job Role** | Looked-up role label (from system job roles) |
| **Job Title** | Custom job title text |
| **Assigned** | Relative timestamp |
| **Actions** | Edit or Delete via dropdown |

### Creating an Assignment
1. Click **Add Assignment**
2. Fill in the form:
   - **User** — Select from all users (required)
   - **Organization** — Select an organization
   - **Business Unit** — Select a BU (filtered by selected org; select an org first)
   - **Product** — Optionally link to a CMS product
   - **Job Role** — Select from categorized job roles (grouped by category in dropdown)
   - **Job Title** — Free text, e.g., "Senior Developer" or "L&D Manager"
   - **Primary Assignment** — Toggle on if this is the user's main assignment
3. Click **Create Assignment**

### Editing an Assignment
1. Click **⋮** → **Edit**
2. Modify organization, BU, product, job role, job title, or primary flag
   > **Note:** The user cannot be changed when editing — create a new assignment instead
3. Click **Save Changes**

### Deleting an Assignment
1. Click **⋮** → **Delete**
2. Confirm in the alert dialog (shows user and org name)

---

## System Roles

### Overview
System Roles control which consoles a user can access. Each role grants access to a specific part of the platform.

### Role Types
Four role cards at the top display user counts:

| Role | Access Granted | Icon Color |
|------|---------------|------------|
| **Administrator** | Full system access, L&D management | Red |
| **Author** | CMS content authoring | Purple |
| **Instructor** | Teaching and grading | Blue |
| **Learner** | Learner portal access | Green |

Click any role card to filter the table below.

### Role Assignments Table
| Column | Description |
|--------|-------------|
| **User** | Username and email |
| **System Role** | Color-coded badge with role icon |
| **Granted** | Date the role was assigned |
| **Actions** | Remove button |

### Assigning a System Role
1. Click **Assign Role**
2. Select a **User** from the dropdown
3. Select a **System Role** — the role description appears below
4. Click **Assign Role**

### Removing a System Role
1. Click the **Remove** button (✕) on any row
2. Confirm in the alert dialog
> ⚠️ Removing a role revokes the user's access to that console.

---

## Content Roles

### Overview
Content Roles control who can author, review, approve, and publish content for each CMS product. These are separate from System Roles.

### Role Types
Seven role cards display user counts per role:

| Role | Permission Level | Icon Color |
|------|-----------------|------------|
| **Owner** | Full product control | Yellow |
| **Approver** | Can approve content | Green |
| **Publisher** | Can publish content | Blue |
| **Author** | Can create content | Purple |
| **Editor** | Can edit content | Orange |
| **Reviewer** | Can review content | Pink |
| **Viewer** | Read-only access | Gray |

Click any card to filter the assignments table.

### Filtering
- **Filter by Product** — Show roles for a specific CMS product
- **Filter by Role** — Show users with a specific content role

### Content Role Assignments Table
| Column | Description |
|--------|-------------|
| **User** | Username |
| **Product** | CMS product title |
| **Content Role** | Color-coded badge with role icon |
| **Assigned** | Date assigned |
| **Actions** | Remove button |

### Assigning a Content Role
1. Click **Assign Role**
2. Select a **User**, **Product**, and **Content Role**
3. Click **Assign Role**

### Removing a Content Role
1. Click the **Remove** button on any row
2. Confirm in the alert dialog

---

## Console Access Matrix

### Overview
A read-only matrix view showing which users have access to which consoles. Useful for auditing permissions at a glance.

### KPI Summary Cards
| Card | Description |
|------|-------------|
| **Total Users** | All registered users |
| **Admin Access** | Users with admin console access |
| **Instructor Access** | Users with instructor console access |
| **CMS Access** | Users with CMS console access |
| **Learner Access** | Users with learner portal access |

### Access Matrix Table
| Column | Description |
|--------|-------------|
| **User** | Username and email |
| **System Roles** | Badges showing all assigned roles |
| **Admin** | ✅ Green check or ❌ gray X |
| **CMS** | ✅ Green check or ❌ gray X |
| **Instructor** | ✅ Green check or ❌ gray X |
| **Learner** | ✅ Green check or ❌ gray X |

Use the **search bar** to find specific users.

> This page is read-only. To modify access, use the **System Roles** page.

---

## Cohorts

### Overview
Cohorts are groups of learners organized for collective management and reporting (e.g., "Sales Team Q1 2026", "New Hires March 2026").

### Cohorts Table
| Column | Description |
|--------|-------------|
| **Cohort** | Name and description |
| **Learners** | Number of members |
| **Courses** | Number of assigned courses |
| **Completion** | Progress bar with percentage |
| **Actions** | View button to open detail page |

Click any row to navigate to the cohort detail page.

### Creating a Cohort
1. Click **Create Cohort**
2. Enter:
   - **Cohort Name** — e.g., "Sales Team Q1 2026" (required)
   - **Description** — Optional description
3. Click **Create Cohort**

### Cohort Detail Page
After clicking into a cohort, you'll see:

**Breadcrumbs:** Cohorts → {Cohort Name}

**Summary Cards:**
| Card | Description |
|------|-------------|
| **Total Members** | Number of learners in the cohort |
| **Assigned Courses** | Number of courses linked to the cohort |
| **Completion Rate** | Overall completion percentage |

**Members Table:**
| Column | Description |
|--------|-------------|
| **Learner** | Avatar, name, and email |
| **Status** | Enrollment status chip |
| **Progress** | Progress bar with percentage |
| **Courses** | "X / Y completed" |

**Adding Members:**
1. Click **Add Member**
2. Select a learner from the dropdown (only shows learners not already in the cohort)
3. Click **Add Member**

---

## Courses (Learning Products)

### Overview
This page shows all CMS learning products and their status. Course content is created and managed in the CMS Console; this page provides an administrative overview.

### KPI Summary Cards
| Card | Description |
|------|-------------|
| **Total Products** | All learning products in CMS |
| **Published** | Products available to learners |
| **Draft** | Products in development |
| **Total Enrollments** | Enrollments across all products |

### Products Table
| Column | Description |
|--------|-------------|
| **Product** | Title and product key |
| **Status** | Published (green), Draft (gray), In Review (amber), Archived (outline) |
| **Difficulty** | Beginner, Intermediate, or Advanced |
| **Duration** | Estimated time (e.g., "2h 30m") |
| **Enrollments** | Number of enrolled users |
| **Created** | Creation date |
| **Action** | "Edit in CMS" button to jump to CMS Console |

Click any row to view the product in CMS Console.

### Opening CMS Console
Click the **Open CMS Console** button to navigate directly to the CMS Products page for full content management.

### Course Configuration
Click into a course to see its configuration page:

**Course Settings Form:**
| Field | Description |
|-------|-------------|
| **Course Title** | Name of the course |
| **Description** | Full course description |
| **Category** | Subject area classification |
| **Level** | Beginner, Intermediate, or Advanced |
| **Duration** | Estimated time in minutes |
| **Enrollment Mode** | Mandatory, Self-Enroll, or Request-based |
| **Course Visibility** | Toggle to show/hide in catalog |

**Course Stats (Right Panel):**
- Enrolled Learners count
- Average Completion percentage
- Total Duration

---

## Enrollments

### Overview
Manage all user-to-course enrollments from this page. Track progress, enrollment status, and due dates.

### KPI Summary Cards
| Card | Description |
|------|-------------|
| **Total Enrollments** | Overall enrollment count |
| **In Progress** | Active enrollments |
| **Completed** | Finished enrollments |
| **Overdue** | Past-due enrollments (red) |

### Enrollments Table
| Column | Description |
|--------|-------------|
| **Learner** | Avatar, name, and email |
| **Course** | Course title and category |
| **Status** | Color-coded status chip |
| **Progress** | Small progress bar with percentage |
| **Enrolled** | Enrollment date |
| **Due Date** | Due date or dash if none set |

### Creating an Enrollment
1. Click **Add Enrollment**
2. Select a **Learner** (only users with "learner" role shown)
3. Select a **Course** from available courses
4. Click **Create Enrollment**

---

## Reports & Analytics

### Overview
The reporting dashboard provides visual analytics and exportable data for platform-wide insights.

### Date Range Filter
Select the analysis period from the dropdown:
- Last 7 days
- Last 30 days
- Last 90 days
- This year

### KPI Summary Cards
| Card | Description |
|------|-------------|
| **Total Users** | Registered user count |
| **Courses** | Available course count |
| **Enrollments** | Enrollment count |
| **Avg Progress** | Average progress percentage |

### Charts

#### Enrollment Distribution (Donut Chart)
Visual breakdown of enrollments by status — shows color-coded segments with a legend listing each status and its count.

#### User Growth (Line Chart)
Trend line showing new user registrations over the selected date range.

#### Course Performance (Bar Chart)
Side-by-side comparison of enrollments vs. completions for each course.

### Quick Reports (Export)
Three export cards for downloadable data:

| Report | Description | Action |
|--------|-------------|--------|
| **Users Report** | Full user list export | Export CSV |
| **Enrollments Report** | All enrollments with status | Export CSV |
| **Cohort Stats** | Top 3 cohorts with completion rates | View summary |

---

## Audit Trail & Access Log

### Overview
Track every system activity with a dual-tab audit system. The **Audit Trail** tab shows entity mutations scoped to admin entities (User, Cohort, Course, Enrollment, System). The **Access Log** tab shows login/logout events with user details and IP addresses.

### Tabs
| Tab | Scope | Purpose |
|-----|-------|--------|
| **Audit Trail** | User, Cohort, Course, Enrollment, System | Entity create/update/delete/link/unlink operations |
| **Access Log** | Authentication events only | Login and logout events with timestamps, IP, and browser info |

### Filtering (Audit Trail)
The toolbar provides four filter options:
- **Search** — Free-text search across actions, actors, and targets
- **Date Range** — Last 24 hours, 7 days, 30 days, or 90 days
- **Entity Type** — User, Cohort, Course, Enrollment, System
- **Severity** — Info, Warning, Error, Critical

### Audit Trail Table
| Column | Sortable | Description |
|--------|----------|-------------|
| **Time** | Yes | Relative time + absolute timestamp |
| **Action** | Yes | Color-coded entity icon + action name |
| **Actor** | No | User who performed the action, or "System" |
| **Target** | No | Affected resource name |
| **Severity** | No | Info (blue), Warning (amber), Error (red), Critical (dark red) |
| **IP Address** | No | Source IP in monospace font |

### Access Log Table
| Column | Description |
|--------|-------------|
| **Time** | Login or logout timestamp |
| **Action** | Login (green icon) or Logout (red icon) |
| **User** | Name and email of the user |
| **IP Address** | Source IP address |
| **Browser / Device** | User agent information (browser name and device) |

### Link & Unlink Tracking
The audit trail tracks all content linking and unlinking operations:
- Module ↔ Product links
- Unit ↔ Module links
- Assessment ↔ Unit / Path associations
- Topic, Persona, Skill, FAQ, Feature assignments
- Enrollment creation

### Color Coding
| Entity Type | Color |
|-------------|-------|
| User | Blue |
| Course | Purple |
| Cohort | Green |
| Enrollment | Amber |
| System | Gray |

### Pagination
- 25 entries per page
- Navigate with Previous / Next buttons
- Shows "Showing X-Y of Z entries"

### Exporting
Click **Export CSV** to download up to 1,000 log entries matching your current filters. The export respects the active tab (Audit Trail or Access Log).

---

## Notifications

### Overview
Manage notification templates and send announcements to groups of users.

### Notification Templates
Six pre-configured templates are displayed, each with an enable/disable toggle:

| Template | Type | Trigger |
|----------|------|---------|
| **Welcome Email** | Email | User registration |
| **Course Assignment** | Email + In-App | Course enrollment |
| **Due Date Reminder** | Email + In-App | 7 days before due date |
| **Overdue Alert** | Email + In-App | Past due date |
| **Course Completion** | Email | Course completion |
| **Weekly Progress Digest** | Email | Every Monday (disabled by default) |

Notification types are color-coded:
- 📧 **Email** — Blue badge
- 💬 **In-App** — Purple badge
- 📧💬 **Both** — Green badge

### Recent Notifications
The right panel shows the 3 most recent notifications with:
- Subject line
- Recipient count
- Delivery timestamp
- Status: Delivered (green), Pending (amber), or Failed (red)

### Composing a Notification
1. Click **Compose Notification**
2. Select **Recipients**: All Users, All Learners, All Instructors, or All Administrators
3. Enter a **Subject** line
4. Write your **Message** in the text area
5. Click **Send Notification**

---

## Integrations

### Overview
Connect and manage external services that power your LearnHub platform.

### Status Summary Cards
| Card | Description |
|------|-------------|
| **Active Integrations** | Count of connected services (green) |
| **Available to Connect** | Count of disconnected services (gray) |
| **Needs Attention** | Count of services with errors (red) |

### Available Integrations
Integrations are grouped by category:

| Integration | Category | Description |
|-------------|----------|-------------|
| **PostgreSQL Database** | Data | Primary data store |
| **Strapi CMS** | Content | Content management backend |
| **Email Service (SMTP)** | Communication | Email delivery service |
| **Single Sign-On (SAML)** | Authentication | Enterprise SSO integration |
| **Webhooks** | Automation | Event-driven automation |

Each integration card shows:
- **Name** and **description**
- **Enable/Disable toggle**
- **Status badge:** Connected (green), Disconnected (gray), or Error (red)
- **Last sync timestamp** (when connected)
- **Sync button** — Trigger a manual sync
- **Configure button** — Open settings

### Configuring Integrations

**SSO (SAML) Configuration:**
| Field | Description |
|-------|-------------|
| Identity Provider URL | Your SAML IdP endpoint |
| Entity ID | Service provider entity identifier |
| Certificate | X.509 certificate for SAML signing |

**Webhooks Configuration:**
| Field | Description |
|-------|-------------|
| Webhook URL | Destination URL for event payloads |
| Secret Key | Shared secret for payload signing |

Click **Save & Enable** to activate the integration.

---

## Platform Settings

### Overview
Configure system-wide session and security policies. Accessible via **Settings** in the Admin sidebar.

### Session Timeouts
| Setting | Range | Default | Description |
|---------|-------|---------|-------------|
| **Idle Timeout** | 5–480 min | 30 min | Sessions expire after this period of inactivity |
| **Absolute Timeout** | 1–72 hr | 12 hr | Maximum session duration regardless of activity |
| **Warning Before Expiry** | 1–30 min | 5 min | Show a warning dialog this many minutes before expiry |

### Concurrent Sessions
| Setting | Default | Description |
|---------|---------|-------------|
| **Allow Concurrent Sessions** | Enabled | When disabled, each new login terminates all existing sessions |
| **Maximum Concurrent Sessions** | 3 | Oldest sessions are terminated when this limit is exceeded (1–10) |

### Session Timeout Warning
When a session is about to expire, users see a modal dialog with:
- A countdown timer showing time remaining
- **Continue Working** button (for idle timeouts) — extends the session
- **Log Out Now** button — immediately ends the session
- For absolute timeouts, only the logout option is shown (session cannot be extended)

### Security Information
- Sessions are stored server-side in PostgreSQL
- Cookies are HTTP-only and secure (SameSite=Lax)
- Passwords are hashed with bcrypt (12 rounds)
- All authentication events are logged in the audit trail
- Session policy changes are audit-logged

---

## Roles & Permissions

### Overview
A visual permission matrix showing what each system role can and cannot do. Accessible via the route `/admin/roles`.

### Role Selection (Left Panel)
Three system role cards:
- **Administrator** — Amber shield icon, full platform access
- **Instructor** — Purple book icon, teaching and content
- **Learner** — Blue people icon, course consumption

Click a role card to view its permission matrix on the right.

### Permission Matrix (Right Panel)
Permissions are organized into 6 groups:

| Group | Permissions |
|-------|-------------|
| **User Management** | View Users, Create Users, Edit Users, Delete Users |
| **Course Management** | View Courses, Manage Courses |
| **Cohort Management** | Manage Cohorts |
| **Enrollment Management** | Manage Enrollments |
| **Reports & Analytics** | View Reports |
| **System Settings** | Manage Settings |

Each permission row shows:
- Permission name and description
- 👁️ Green eye icon if enabled
- Toggle switch to enable/disable

> **Note:** Administrator permissions are locked and cannot be modified (full access by default).

---

## Common Patterns Across the Console

### Data Tables
All tables throughout the Admin Console share these features:
- **Search** — Type to filter rows by keywords
- **Column Sorting** — Click sortable column headers to sort ascending/descending
- **Column Filtering** — Some columns support value-based filtering (e.g., Status: Active/Inactive)
- **Sticky Headers** — Table headers remain visible while scrolling
- **Refresh** — Click the refresh button to reload data
- **Empty States** — Informative messages with action buttons when no data exists

### Forms and Validation
- All forms validate in real-time using Zod schemas
- Required fields are marked with **\***
- Error messages appear inline below each field
- Buttons show loading state ("Creating...", "Saving...", etc.) during submission

### Toasts / Notifications
Every action provides feedback via toast notifications:
- ✅ **Success** — Green toast confirming the action
- ❌ **Error** — Red destructive toast with error details

### Responsive Design
- The console adapts from mobile (single column) to desktop (multi-column) layouts
- Sidebar collapses on smaller screens
- Data tables become horizontally scrollable
- Supports both light and dark modes

### Keyboard Shortcuts
| Action | Shortcut |
|--------|----------|
| Save | Ctrl/Cmd + S |
| Search | Ctrl/Cmd + K |

---

## Tips for Administrators

1. **Set up your hierarchy first** — Create Organizations → Business Units → then map users
2. **Use bulk import** — Save time by importing users via CSV instead of one-by-one
3. **Assign System Roles early** — Users need roles to access consoles
4. **Monitor audit logs** — Check weekly for unusual activity
5. **Use the Console Access Matrix** — Quickly verify who has access to what
6. **Export reports regularly** — Keep records of enrollment and progress data
7. **Configure notification templates** — Enable/disable templates based on your communication needs
8. **Mark primary assignments** — Use the primary flag in User Org Map for users with multiple assignments

---

## Troubleshooting

### User can't access a console
1. Check the **Console Access Matrix** page
2. Verify the user has the correct **System Role** assigned
3. Ensure the user's account is **Active** (not deactivated)

### User dropdown not working in a form
1. Verify the API is responding (check browser console for network errors)
2. Refresh the page and try again
3. Check the user has proper admin permissions

### Content roles not appearing
1. Ensure CMS products exist (check the **Courses** page)
2. Content roles require both a user and a product selection

### Business Unit filter shows no options
1. Select an **Organization** first — BUs are filtered by the selected org
2. Ensure business units have been created for that organization

### Export/CSV download not working
1. Check your browser's download settings and pop-up blockers
2. Try a different browser if the issue persists

---

*Last Updated: March 2026*
