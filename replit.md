# LearnHub LMS

## Overview

LearnHub is an enterprise Learning Management System (LMS) built with a React frontend and Express backend. The application supports three user roles (learner, instructor, admin) with role-based dashboards and navigation. It manages courses, modules, lessons, cohorts, enrollments, and learning progress tracking.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (light/dark mode support)
- **Forms**: React Hook Form with Zod validation
- **Design System**: Material Design 3 adapted for enterprise learning with Inter font family

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API Pattern**: REST API with `/api` prefix
- **Authentication**: Simple session-based auth with localStorage persistence on client
- **Build**: esbuild for server bundling, Vite for client bundling

### Data Layer
- **ORM**: Drizzle ORM
- **Database**: PostgreSQL (configured via DATABASE_URL environment variable)
- **Schema Location**: `shared/schema.ts` - contains all table definitions and Zod validation schemas
- **Migrations**: Drizzle Kit with `db:push` command

### Key Data Models
- **Users**: Roles include learner, instructor, admin
- **Courses**: Units containing modules and lessons with enrollment modes
- **Modules/Lessons**: Hierarchical content structure
- **Cohorts**: Groups of learners with assigned instructors
- **Enrollments**: Tracks user course assignments and progress
- **Progress**: Lesson-level completion tracking with status states

### Project Structure
```
client/           # React frontend application
  src/
    components/   # Reusable UI components
    components/ui # shadcn/ui primitives
    pages/        # Route pages organized by role (learner/, instructor/, admin/)
    lib/          # Utilities, auth context, query client
    hooks/        # Custom React hooks
server/           # Express backend
  routes.ts       # API endpoint definitions
  storage.ts      # Data access layer interface
  vite.ts         # Vite dev server integration
shared/           # Shared code between client/server
  schema.ts       # Drizzle schema and TypeScript types
```

### Role-Based UI
- **Learner Portal**: Dashboard, My Learning, Catalog, Course viewer, Learning history, CMS content viewing
- **Instructor Console**: Dashboard, Cohort management, Learner progress tracking
- **Admin Console**: Dashboard, User management, Cohort administration, Course management
- **CMS Console**: Content management for Products, Modules, Units, Paths, Assessments, Certifications, Badges, Taxonomy, Knowledge Base

## Demo Credentials
- **Learner**: demo_learner / demo123
- **Instructor**: demo_instructor / demo123  
- **Admin**: demo_admin / demo123

Role switching is available via the user menu dropdown in the sidebar footer.

## Database Storage
- **Storage**: PostgreSQL database via Drizzle ORM (replaced in-memory storage)
- **Connection**: External PostgreSQL at 34.46.225.176:5432, database: click_analytics, schema: learnhub
- **Environment Variables**: DATABASE_HOST, DATABASE_PORT, DATABASE_NAME, DATABASE_USERNAME, DATABASE_PASSWORD
- **Schema**: All tables defined in `shared/schema.ts` using Drizzle's `learnhubSchema.table` function
- **Field Naming**: Database uses snake_case (e.g., `password_hash`, `last_login_at`), Drizzle maps to camelCase in TypeScript

## CMS Architecture (Reuse-First Design)

The CMS uses a reuse-first content architecture with link tables for content reuse:

### Key Design Principles
- **Modules are NOT directly tied to products** - Use `cms_product_modules` link table
- **Units are NOT directly tied to modules** - Use `cms_module_units` link table
- **Learning Paths link to Units** - Use `cms_learning_path_units` link table

### Content Workflow States
- `draft` → `in_review` → `published` → `archived`

### CMS Tables (in learnhub schema)
- **Products**: Courses/training programs with metadata
- **Modules**: Reusable content containers linked to products
- **Units**: Individual lessons/content items linked to modules
- **Unit Blocks**: Content blocks within units (text, video, quiz, etc.)
- **Learning Paths**: Curated sequences of units
- **Assessments**: Quizzes and exams with questions
- **Certifications/Badges**: Credentials issued upon completion
- **Taxonomy**: Categories and tags for organization
- **Knowledge Base**: FAQs and glossary terms

### Learner CMS Access
- Published CMS products appear in the Catalog (with "CMS" badge)
- `/api/learner/cms-products` - Lists published CMS products
- `/api/learner/cms-paths` - Lists published learning paths
- Only published content (products, modules, units) is visible to learners

## Recent Changes (January 2026)
- Added enterprise CMS with reuse-first architecture and 37+ tables
- Integrated CMS Console accessible via role switcher for admin users
- Added learner-facing CMS content viewing in catalog
- Migrated from in-memory storage (MemStorage) to PostgreSQL database (DatabaseStorage)
- Created `server/db.ts` for database connection management
- Updated `server/storage.ts` with DatabaseStorage class using Drizzle ORM queries
- Updated `shared/schema.ts` to use `pgTable` for public schema (not custom schema)
- Fixed field naming: `password` → `passwordHash`, `lastLogin` → `lastLoginAt`, `isEnabled` → `isPublished`
- Seeded database with demo users, courses, modules, lessons, enrollments, and cohorts
- **Added Media Library** (`/cms/media`) - Grid/list views, category filtering, folder navigation, Object Storage integration
- **Added CMS Detail Pages** for content linking:
  - `/cms/products/:id` - Product detail with module linking UI
  - `/cms/modules/:id` - Module detail with unit linking UI
  - `/cms/units/:id` - Unit detail view
- **Added API Routes** for fetching linked content:
  - `GET /api/cms/products/:productId/modules` - Get modules linked to product
  - `GET /api/cms/modules/:moduleId/units` - Get units linked to module
- Fixed schema for link tables (`cms_product_modules`, `cms_module_units`) - uses composite primary keys
- **Added Assessment Experience**: Full quiz/exam taking with timer, question navigation, auto-save, scoring, and detailed results review
- **Added Progress Tracking System** (4 new tables):
  - `cms_unit_progress` - Tracks learner progress through individual units (status, time spent, completion)
  - `cms_path_progress` - Tracks progress through learning paths (auto-calculated from unit completions)
  - `issued_certifications` - Records certifications earned by learners with certificate numbers and expiry dates
  - `issued_badges` - Records badges earned by learners
- **Added Credential Issuance**: Automatic certification and badge issuance upon assessment pass or unit completion
- **Added Learner Progress API Endpoints**:
  - `GET /api/learner/unit-progress` - Get all unit progress for current user
  - `GET /api/learner/unit-progress/:unitId` - Get progress for specific unit
  - `POST /api/learner/unit-progress/:unitId` - Update unit progress
  - `POST /api/learner/units/:unitId/complete` - Mark unit as complete (triggers path updates + credential checks)
  - `GET /api/learner/path-progress` - Get all path progress for current user
  - `GET /api/learner/path-progress/:pathId` - Get progress for specific path
  - `GET /api/learner/certifications` - Get issued certifications
  - `GET /api/learner/badges` - Get issued badges
  - `GET /api/learner/credentials` - Get all credentials (certifications + badges)
- **Added Rich Text Editor**: Unit editor has formatting toolbar with bold, italic, underline, headings (H1-H3), bullet/numbered lists, blockquotes, and format selection (markdown, HTML, plain text)
- **Added Video Embed Enhancement**: Auto-detection for YouTube, Vimeo, and Loom URLs with platform badges and preview functionality
- **Added Review Comments System**: 4 API endpoints for commenting on products, modules, units, and blocks with severity levels and threaded replies support
  - `POST /api/cms/comments` - Create new comment
  - `GET /api/cms/:entityType/:entityId/comments` - Get comments for entity
  - `PATCH /api/cms/comments/:commentId/resolve` - Resolve/unresolve comment
  - `GET /api/cms/:entityType/:entityId/comments/count` - Get comment counts
- **Added Content Scheduling API**: Endpoint for scheduling publish/unpublish dates on products, units, and paths
  - `PATCH /api/cms/:entityType/:entityId/schedule` - Set scheduledPublishAt and scheduledUnpublishAt
- **Added Credential Rules Engine**: Comprehensive rule evaluation system with 4 rule types (assessment_pass, unit_complete, path_complete, product_complete), AND logic for multiple rules
  - 2 new tables: `cms_certification_rules`, `cms_badge_rules` 
  - 6 API endpoints for CRUD operations on certification and badge rules
  - Rule evaluation integrated with checkAndIssueCredentials flow
- **Added Rules Management UI**: Rules panel on certification and badge detail pages with add/delete functionality, rule type selection dialog, and visual icons
- **Fixed CMS Navigation**: Certification and badge list cards now navigate to detail pages on click
- **Added Audit Logging System** (2 new tables):
  - `audit_logs` - Tracks admin/system actions with actor, action, entity details, severity levels
  - `activity_events` - Tracks learner activities and events with metadata
  - API: `GET/POST /api/admin/audit-logs`, `GET /api/admin/activity-events`, `GET /api/admin/users/:userId/activity-summary`
  - Admin UI at `/admin/audit` with date range, entity type, and severity filtering
- **Added Bulk Import/Export**:
  - `GET /api/admin/export/users?format=csv` - Export all users as CSV
  - `GET /api/admin/export/enrollments?format=csv` - Export enrollments as CSV
  - `POST /api/admin/import/users` - Bulk create users with validation
- **Added Instructor Analytics Dashboard** (`/instructor/insights`):
  - `GET /api/instructor/analytics?timeRange=` - Aggregated cohort and enrollment data
  - Charts and KPIs for cohort performance, completion rates, active learners
- **Added Instructor Grading Interface** (`/instructor/grading`):
  - `GET /api/instructor/assessment-attempts?status=` - Fetch attempts by status
  - `PATCH /api/instructor/assessment-attempts/:attemptId/grade` - Grade with score/feedback
  - DataTable with status filter, grade dialog with score input (0-100) and feedback
- **Added Admin Analytics Dashboard** (`/admin/reports`):
  - `GET /api/admin/analytics?timeRange=` - Comprehensive aggregations with time filtering
  - KPI cards (users, courses, enrollments, avg progress)
  - PieChart for enrollment distribution, LineChart for user growth, BarChart for course performance
  - Quick export buttons for users and enrollments
- **Added Taxonomy System** with Skills, Topics, and Role Personas:
  - API: CRUD for `/api/cms/skills`, `/api/cms/topics`, `/api/cms/personas`
  - Linking endpoints for products/units: `POST/DELETE /api/cms/products/:productId/topics|personas`
  - Linking endpoints for units: `POST/DELETE /api/cms/units/:unitId/skills|topics`
  - Product detail page has Topics and Target Audience sections with badge-based add/remove UI
- **Added Knowledge Base System** with FAQs and Glossary Terms:
  - API: CRUD for `/api/cms/faqs`, `/api/cms/glossary-terms`
  - Linking endpoints for units: `POST/DELETE /api/cms/units/:unitId/faqs`
- **Added Path Assessment Linking**:
  - `/api/cms/paths/:pathId/assessments` - Link assessments to learning paths
  - Path detail page with assessment linking dialog and order management
- **Added Unit Prerequisites System**:
  - New table: `cms_unit_prerequisites` - Tracks prerequisite relationships between units
  - API: GET/POST/DELETE `/api/cms/units/:unitId/prerequisites`
  - Unit detail page has Prerequisites card with add/remove dialog
  - Supports isRequired flag for required vs optional prerequisites
- **Enhanced Media Content Blocks** (matching Canvas, Moodle, Teachable capabilities):
  - New `MediaPicker` component (`client/src/components/cms/media-picker.tsx`) for unified media selection
  - **Video blocks** now support: Embed mode (YouTube/Vimeo/Loom URLs) OR Upload/Library mode (select from media library or upload video files)
  - **Image blocks** now support: External URL mode OR Upload/Library mode (select from media library or upload images)
  - **New File block type** for document attachments (PDFs, Word docs, spreadsheets, etc.) with upload/URL support, display title, and description fields
  - All block editors integrate with Object Storage for file uploads

## MVP Notes
- Backend has demo fallbacks for unauthenticated requests (allows easy testing)
- For production: routes should require authentication headers
- Data persists across restarts (stored in PostgreSQL)
- **Security Note**: Passwords are stored as plaintext for demo purposes. Production deployment MUST implement bcrypt/argon2 password hashing

## External Dependencies

### Database
- PostgreSQL database (connection via `DATABASE_URL` environment variable)
- Drizzle ORM for database operations
- connect-pg-simple for session storage

### UI/Component Libraries
- Radix UI primitives (dialog, dropdown, tabs, etc.)
- Embla Carousel for carousels
- Recharts for data visualization
- Lucide React for icons

### Form & Validation
- React Hook Form for form state
- Zod for schema validation
- drizzle-zod for generating Zod schemas from Drizzle tables

### Development Tools
- Vite for frontend development and bundling
- esbuild for server bundling
- TypeScript for type safety
- Tailwind CSS with PostCSS/Autoprefixer