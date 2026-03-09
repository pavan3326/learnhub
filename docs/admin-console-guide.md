# LearnHub - Admin Console Guide

## Overview
The Admin Console is the central management hub for LearnHub. Administrators have full control over users, courses, content, credentials, and system settings. This comprehensive guide covers all administrative functions.

---

## Getting Started

### Accessing the Admin Console
1. Log in with administrator credentials
2. Select "Admin" from the role selector
3. You'll arrive at the Admin Dashboard

### Navigation Structure
The admin sidebar includes:
- **Dashboard** - Platform overview
- **Users** - User management
- **Courses** - Course administration
- **Cohorts** - Cohort oversight
- **CMS** - Content Management System
- **Credentials** - Certificates and badges
- **Media Library** - File management
- **Reports** - Analytics and exports
- **Settings** - System configuration
- **Audit Logs** - Audit trail & access log with entity scoping

---

## Admin Dashboard

### Platform Metrics
Real-time statistics:
- **Total Users** - All registered accounts
- **Active Learners** - Currently learning
- **Active Instructors** - Teaching staff
- **Published Courses** - Available content
- **Completion Rate** - Platform average

### Activity Feed
Recent system events:
- New user registrations
- Course publications
- Certificate issuances
- System alerts

### Quick Actions
- Add new user
- Create course
- Review pending content
- Generate reports

---

## User Management

### User List
View all platform users with:
- Name and email
- Role (Learner, Instructor, Admin)
- Status (Active, Inactive)
- Registration date
- Last login

### Creating Users

#### Single User
1. Click "Add User"
2. Enter user details:
   - **First Name** and **Last Name**
   - **Email** (must be unique)
   - **Username** (optional)
   - **Password** (or generate temporary)
   - **Role** - Learner, Instructor, or Admin
3. Save user

#### Bulk Import
1. Click "Import Users"
2. Download CSV template
3. Fill in user data:
   ```
   firstName,lastName,email,role,password
   John,Smith,john@example.com,learner,TempPass123!
   Jane,Doe,jane@example.com,instructor,TempPass456!
   ```
4. Upload CSV file
5. Review import preview
6. Confirm import

### Editing Users
- Click user name to edit
- Update any field
- Change role if needed
- Reset password
- Save changes

### User Roles Explained

| Role | Capabilities |
|------|-------------|
| **Learner** | Take courses, view progress, participate in forums |
| **Instructor** | Manage cohorts, grade assessments, view analytics |
| **Admin** | Full platform access, content management, system settings |

### Deactivating Users
- Click user settings
- Select "Deactivate"
- User loses access but data preserved

---

## Course Management

### Course List
All courses with:
- Title and category
- Publish status (Draft, Published)
- Module and lesson count
- Enrollment count
- Last modified date

### Creating a Course

1. Click "Create Course"
2. Enter course information:
   - **Title** - Course name
   - **Description** - Full course description
   - **Category** - Subject area
   - **Difficulty Level** - Beginner, Intermediate, Advanced
   - **Duration** - Estimated time in minutes
   - **Thumbnail** - Course image
   - **Tags** - Skills and topics
3. Save as draft

### Adding Modules
1. Open course editor
2. Click "Add Module"
3. Enter:
   - Module title
   - Description
   - Order index
4. Save module

### Adding Lessons
1. Select a module
2. Click "Add Lesson"
3. Configure:
   - Lesson title
   - Content type (Video, Text, Quiz)
   - Duration estimate
   - Order within module
4. Add content based on type

### Lesson Content Types

#### Video Lessons
- Upload video file or embed URL
- Add transcript (optional)
- Set chapter markers

#### Reading Lessons
- Rich text editor
- Image embedding
- Formatting options

#### Quiz Lessons
- Add questions (multiple choice, true/false, short answer)
- Set correct answers
- Configure scoring
- Set pass threshold

### Publishing Courses
1. Review all content
2. Preview as learner
3. Click "Publish"
4. Course appears in catalog

---

## CMS - Content Management System

### Overview
The CMS enables reusable content creation following enterprise patterns. Content is organized hierarchically:

```
Products (Courses)
  └── Modules
        └── Units
              └── Unit Blocks (content pieces)
```

### CMS Products
Similar to courses but with more flexibility:
- Create products for different audiences
- Link to learning paths
- Set compliance categories
- Define credential rules

### CMS Modules
Reusable content groupings:
- Can be shared across products
- Independent versioning
- Prerequisite configuration

### CMS Units
Individual learning pieces:
- Various content types
- Assessment integration
- Media embedding
- Taxonomy tagging

### Unit Blocks
Content building blocks:
- Text blocks
- Video blocks
- Image blocks
- Interactive elements
- Media from library

### Content Workflow States
1. **Draft** - Work in progress
2. **In Review** - Awaiting approval
3. **Published** - Visible to learners
4. **Archived** - No longer active

### Content Versioning
LearnHub automatically tracks version history for all CMS entities (products, modules, units, paths, assessments, and certifications). Snapshots are created on every workflow transition.

#### How It Works
- **Automatic snapshots** — Every time an entity moves through a workflow state (e.g., Draft → In Review → Published), the system captures a full content snapshot into the version history
- **Version number increment** — The `versionNo` field increments each time an entity is published, giving a clear published-version counter
- **All entity types covered** — Products, modules, units, learning paths, assessments, and certifications all have version tracking

#### Viewing Version History
1. Open any entity detail page (e.g., a product, module, or unit)
2. Find the **Version History** panel (collapsible card at the bottom)
3. Expand to see all versions with:
   - Version number and workflow state badge
   - Author name and timestamp
   - Changes summary

#### Comparing Versions
- Click the **eye icon** on any version to view a side-by-side diff
- Changed fields are highlighted with before/after values
- Unchanged fields are omitted for clarity

#### Restoring a Previous Version
1. Click **Restore** on the desired version
2. Confirm in the dialog — the system saves the current state as a new version before restoring (fully reversible)
3. The entity's content fields are overwritten with the snapshot values

### Auto-Duration Computation
LearnHub can automatically estimate how long a learning unit, module, or product will take to complete based on its content.

#### How It Works
- **Block-level analysis** — Each content block is analyzed:
  - Text/Rich Text: word count ÷ 200 wpm (average reading speed)
  - Code blocks: word count ÷ 80 wpm (developers read code slower)
  - Quiz questions: 1.5 minutes per question
  - SCORM packages: uses metadata duration or slide count × 2 min
  - Video/Audio: uses stored duration metadata or a fallback estimate
  - Images: 0.5 min, Documents: 5 min, Embeds: 2 min
  - Accordion/Tabs: word count of all nested content
- **1.5× human buffer** — A buffer multiplier accounts for real-world pace (navigation, re-reading, note-taking). A raw 20-minute estimate becomes ~30 minutes displayed.
- **Rounded to 5 minutes** — Final values are rounded up to the nearest 5 minutes for clean display

#### Cascade Roll-Up
- **Unit duration** = sum of all block durations (with buffer)
- **Module duration** = sum of all linked unit durations
- **Product duration** = sum of all linked module durations
- When a unit's duration changes, parent modules and products are automatically updated

#### Auto-Trigger
- Durations recompute automatically when content blocks are created, updated, or deleted
- Authors can also click the **Auto** button next to "Est. Duration" on any detail page to review the breakdown and apply manually

#### Using the Auto Button
1. Go to any unit, module, or product detail page
2. Click the **calculator icon (Auto)** next to "Est. Duration"
3. Review the computed duration with block-level breakdown
4. Click **Apply** to save the computed value

### Content Scheduling
- Set publish date/time
- Schedule content expiration
- Manage release windows

---

## Learning Paths

### Creating a Learning Path
1. Click "Create Learning Path"
2. Enter path details:
   - Title and description
   - Target audience
   - Estimated duration
   - Difficulty level
3. Add courses/products in sequence
4. Set prerequisites
5. Define completion requirements
6. Publish path

### Path Subscriptions
- View subscriber list
- Track path progress
- Manage access

### AI Learning Path Builder
CMS authors with Author+ access can use the AI-powered path builder (available in the CMS Console > Learning Paths) to:
- **Goal-Driven Generation** — Describe a learning objective and let AI select/sequence units from the published catalog
- **Auto-Cluster** — One-click analysis groups all published content into 2–5 thematic learning paths
- **Extend Path** — AI suggests additional units to expand an existing path
- **Prerequisite Inference** — AI analyzes topic/skill overlaps to suggest unit prerequisites with confidence scoring
- **Badge Linkage** — Optionally auto-generate a completion badge linked to the path via `path_complete` rule

---

## Assessments

### Creating Assessments
1. Navigate to Assessments
2. Click "Create Assessment"
3. Configure:
   - Title and description
   - Time limit (optional)
   - Passing score
   - Retake policy
4. Add questions

### Question Types
- **Multiple Choice** - Single correct answer
- **Multiple Select** - Multiple correct answers
- **True/False** - Binary choice
- **Short Answer** - Free text response
- **Essay** - Long-form response (requires grading)

### Question Settings
- Point value
- Randomization
- Feedback for answers
- Hints (optional)

### Linking to Courses
- Associate with specific lessons
- Set as module prerequisite
- Configure as final exam

---

## Credentials

### Certifications

#### Creating a Certificate
1. Go to Credentials > Certifications
2. Click "Create Certification"
3. Configure:
   - Certificate name
   - Description
   - Template design
   - Validity period (if expires)
4. Set issuance rules

#### Issuance Rules
Define when certificates are awarded:
- Course completion
- Assessment score threshold
- Learning path completion
- Manual approval

### Badges

#### Creating a Badge
1. Go to Credentials > Badges
2. Click "Create Badge"
3. Configure:
   - Badge name
   - Badge key (unique identifier)
   - Description
   - Icon/image
   - Priority tier (P0=Critical, P1=High, P2=Medium, P3=Low)
4. Set earning criteria

#### Badge Priority Tiers
| Tier | Use Case | Example |
|------|----------|----------|
| P0 | Critical achievements, compliance milestones | "Compliance Certified" |
| P1 | Major learning milestones | "Advanced Practitioner" |
| P2 | Engagement and participation | "Forum Champion" |
| P3 | Fun/motivational achievements | "Early Bird", "7-Day Streak" |

#### Badge Criteria Examples
- First course completed
- 7-day learning streak
- Top performer in cohort
- Forum contributor
- Assessment score above threshold

#### Badge Audit Trail
- All badge issuances are recorded in the audit log
- Shows who earned what badge, when, and the trigger event
- Revocation is also audited with reason tracking

### Viewing Issued Credentials
- See all issued certificates/badges
- Filter by user, course, or date
- Revoke if necessary

---

## Media Library

### Uploading Media
1. Go to Media Library
2. Click "Upload"
3. Select files (images, videos, documents)
4. Add metadata:
   - Title
   - Description
   - Tags
5. Upload completes to object storage

### Organizing Media
- Create folders
- Tag for easy search
- Filter by type

### Using Media in Content
- Browse library when creating content
- Insert images/videos
- Embed in unit blocks

### Supported Formats
- **Images**: JPG, PNG, GIF, SVG
- **Videos**: MP4, WebM
- **Documents**: PDF
- **Audio**: MP3, WAV

---

## Taxonomy

### Skills
Define learnable skills:
- Create skill categories
- Link to courses/units
- Enable catalog filtering

### Topics
Subject matter organization:
- Create topic hierarchy
- Tag content
- Improve searchability

### Role Personas
Target audience definitions:
- Create personas (e.g., "New Manager")
- Associate content
- Personalize recommendations

---

## Knowledge Base

### FAQs
Create frequently asked questions:
- Question and answer
- Category assignment
- Link to related content
- Display in Help Center

### Glossary
Define platform terminology:
- Term and definition
- Related terms
- Contextual display in content

---

## Audit Trail & Access Log

### Dual-Tab System
The audit page has two tabs:
- **Audit Trail** — Entity mutations (create, update, delete, link, unlink) scoped to admin entities (User, Cohort, Course, Enrollment, System)
- **Access Log** — Login and logout events with user details, IP address, and browser/device info

### What's Tracked
- User actions (create, update, deactivate, role changes)
- Enrollment creation and management
- Course and cohort operations
- All linking/unlinking operations (module↔product, unit↔module, assessment associations, taxonomy assignments)
- Login/logout events with IP and user agent
- System events (errors, notifications)
- Session policy changes

### Viewing Logs
- Filter by date range (24h, 7d, 30d, 90d)
- Filter by entity type
- Filter by severity (Info, Warning, Error, Critical)
- Search by keyword

### Log Details
Each audit trail entry includes:
- Timestamp
- Actor (user who performed the action)
- Action type with entity icon
- Affected resource
- Severity level
- IP address

Each access log entry includes:
- Timestamp
- Action (Login/Logout with colored icon)
- User name and email
- IP address
- Browser / Device information

### Exporting Logs
- Download as CSV (up to 1,000 entries)
- Export respects active tab and filters
- Compliance reporting

---

## Platform Settings

### Session Management
Configure enterprise session policies from the **Settings** page:

#### Session Timeouts
- **Idle Timeout** (5–480 min, default 30 min) — Sessions expire after inactivity
- **Absolute Timeout** (1–72 hr, default 12 hr) — Maximum session duration
- **Warning Before Expiry** (1–30 min, default 5 min) — Shows countdown modal

#### Concurrent Sessions
- **Allow Concurrent Sessions** (default: enabled) — Toggle multi-device access
- **Maximum Concurrent Sessions** (1–10, default 3) — Oldest sessions pruned on login

#### Session Warning Modal
Users see a warning dialog before session expiry with a countdown timer:
- Idle timeout: "Continue Working" button extends the session
- Absolute timeout: Only "Log Out Now" is available

All setting changes are audit-logged.

---

## Reports and Analytics

### Available Reports

#### User Reports
- Active users by date
- Registration trends
- Role distribution
- Login frequency

#### Course Reports
- Enrollment by course
- Completion rates
- Average scores
- Time to completion

#### Progress Reports
- Learner progress summary
- Cohort comparisons
- Overdue enrollments

### Generating Reports
1. Select report type
2. Configure filters:
   - Date range
   - Courses/cohorts
   - User groups
3. Preview data
4. Export (PDF or CSV)

### Scheduled Reports
- Set up recurring reports
- Configure recipients
- Automatic email delivery

---

## Bulk Operations

### Bulk User Import
See User Management section.

### Bulk Enrollment Import
1. Download enrollment template
2. Fill with user-course pairs:
   ```
   userEmail,courseId,dueDate
   john@example.com,course-123,2026-03-01
   ```
3. Upload and process
4. Review results

### Bulk Export
- Export user list
- Export enrollments
- Export progress data

---

## Email Notifications

### Notification Types
- **Welcome** - New user registration
- **Enrollment** - Added to course
- **Reminder** - Approaching deadline
- **Completion** - Course finished
- **Credential** - Certificate/badge earned

### Template Management
- Edit notification templates
- Customize subject and body
- Use merge fields ({{user.name}}, {{course.title}})

### Notification Queue
- View pending notifications
- Check delivery status
- Retry failed sends

---

## System Configuration

### General Settings
- Platform name
- Logo and branding
- Default language
- Timezone

### Security Settings
- Password requirements
- Session timeout
- Failed login limits

### Integration Settings
- Email provider (SendGrid/Resend)
- Object storage
- External systems

---

## Best Practices

### User Management
1. Use consistent naming conventions
2. Regularly audit inactive accounts
3. Enforce strong passwords
4. Review role assignments periodically

### Content Management
1. Follow the content workflow
2. Use version control
3. Test before publishing
4. Archive outdated content

### System Maintenance
1. Review audit logs weekly
2. Monitor system metrics
3. Keep documentation updated
4. Plan for scalability

---

## Troubleshooting

### Common Issues

**User can't log in**
- Check account status
- Reset password
- Verify email address

**Content not appearing**
- Verify publish status
- Check user permissions
- Clear cache

**Notifications not sending**
- Check email configuration
- Review notification queue
- Verify recipient email

**Slow performance**
- Check active user count
- Review large media files
- Optimize database queries

---

## Keyboard Shortcuts

| Action | Shortcut |
|--------|----------|
| Save | Ctrl/Cmd + S |
| Search | Ctrl/Cmd + K |
| New item | Ctrl/Cmd + N |

---

## Glossary of Terms

| Term | Definition |
|------|------------|
| **Cohort** | Group of learners learning together |
| **CMS** | Content Management System |
| **Credential** | Certificate or badge |
| **Enrollment** | User assigned to a course |
| **Learning Path** | Structured sequence of courses |
| **Module** | Group of related lessons |
| **Unit** | Individual piece of content |
| **Unit Block** | Content building block |

---

*Last Updated: January 2026*
