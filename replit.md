# LearnHub LMS

## Overview
LearnHub is an enterprise Learning Management System (LMS) designed to manage and deliver educational content. It supports three distinct user roles: learner, instructor, and administrator, each with tailored dashboards and navigation. The system facilitates course management, module and lesson delivery, cohort organization, enrollment tracking, and comprehensive learning progress monitoring. A key feature is its robust, reuse-first enterprise Content Management System (CMS) that supports various content types, sophisticated content linking, and a flexible credentialing system including certifications and badges. The platform also includes advanced analytics for instructors and administrators, a media library, and a rich set of learner-facing features like learning paths, an assessment engine, and a help center. The business vision is to provide a comprehensive, scalable, and intuitive learning platform capable of supporting diverse educational needs and fostering continuous learning.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui built on Radix UI
- **Styling**: Tailwind CSS with CSS variables for theming (light/dark mode)
- **Forms**: React Hook Form with Zod validation
- **Design System**: Material Design 3 adapted for enterprise learning

### Backend
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API Pattern**: REST API with `/api` prefix
- **Authentication**: Session-based with localStorage persistence
- **Build**: esbuild for server, Vite for client

### Data Layer
- **ORM**: Drizzle ORM
- **Database**: PostgreSQL
- **Schema**: `shared/schema.ts` for table definitions and Zod validation
- **Migrations**: Drizzle Kit (`db:push`)

### Key Data Models
- **Users**: Learner, Instructor, Admin roles
- **Courses**: Units of learning with modules and lessons
- **Modules/Lessons**: Hierarchical content structure
- **Cohorts**: Groups of learners
- **Enrollments**: User course assignments and progress
- **Progress**: Lesson-level completion tracking
- **CMS Entities**: Products, Modules, Units, Unit Blocks, Learning Paths, Assessments, Certifications, Badges, Taxonomy (Skills, Topics, Personas), Knowledge Base (FAQs, Glossary), Content Versions
- **Discussion Forums**: Forums, Threads, Replies (with nested support)
- **Email Notifications**: Notification queue with template support

### Project Structure
- `client/`: React frontend
- `server/`: Express backend
- `shared/`: Shared code (Drizzle schema, types)

### Role-Based UI
- **Learner Portal**: Dashboard, Catalog, Course Viewer, Learning Paths, Forums, Search, Help Center
- **Instructor Console**: Dashboard, Cohort Management, Learner Progress, Grading Interface, Analytics
- **Admin Console**: Dashboard, User/Course/Cohort Management, CMS Content Management, Media Library, Audit Logs, Analytics, Bulk Import/Export, Organizational Management

### Admin Organizational Management Pages (2026-01)
- **Organizations** (`/admin/organizations`): Full CRUD for managing parent company entities with orgKey, name, logo, and active status
- **Business Units** (`/admin/business-units`): Full CRUD for managing organizational divisions with filtering by organization
- **System Roles** (`/admin/system-roles`): View/assign system roles (admin, author, instructor, learner) to users with role cards showing counts
- **Content Roles** (`/admin/content-roles`): View/assign 7-level content authoring roles per product (owner, approver, publisher, author, editor, reviewer, viewer)
- **Console Access Matrix** (`/admin/console-access`): Read-only matrix view showing which users have access to which consoles based on their roles

### Multi-Role Access Control System (2026-01)
The platform implements sophisticated role-based access control where users can have multiple concurrent roles:

**Organizational Hierarchy**:
- Organizations → Business Units → Products (CMS Products as source of truth)
- Users assigned to products via `user_org_assignments` table
- Job roles: developer, product_manager, trainer, learner, business_user

**System Roles** (stored in `user_system_roles` table):
- `admin`: Full system access, L&D administrators
- `author`: CMS content authoring for assigned products
- `instructor`: Teaching, grading, cohort management
- `learner`: Learner portal access (default for all users)
- `client_admin`: Client organization administrator
- `client_learner`: Client organization learner

**Product Content Roles** (stored in `product_content_roles` table):
- `owner`: Full control including delete (permission level 100)
- `approver`: Can approve content for publishing (permission level 80)
- `publisher`: Can publish approved content (permission level 70)
- `author`: Can create and edit content (permission level 60)
- `editor`: Edit existing content (permission level 50)
- `reviewer`: Review and comment on content (permission level 40)
- `viewer`: Read-only access (permission level 10)

**Console Access Rules** (computed via `getUserAccessContext`):
- Learner Portal: All active users
- CMS Console: Users with `author` system role + assigned products
- Instructor Console: Users with `instructor` system role
- Admin Console: Users with `admin` system role
- Client Dashboard: Users in client organizations

**Key API Endpoints**:
- `GET /api/auth/access-context`: Returns full user access context with roles, org assignment, and console access
- `GET /api/auth/authorable-products`: Returns list of products user can author content for

**Frontend Integration**:
- `AuthContext` provides `consoleAccess` object for conditional UI rendering
- `AppSidebar` dynamically shows only consoles user has permission to access
- CMS Products page filters by authorable products for non-admin users

**Backend Authorization** (enforced in `server/routes.ts`):
- `requireAuth`: Validates user is authenticated via x-user-id header
- `requireSystemRole`: Checks user has required system role(s) via getUserAccessContext
- `requireProductAuthorization`: Checks user can author content for specific product
- CMS mutation routes (POST/PUT/DELETE) require 'admin' or 'author' system role
- Delete operations require 'admin' role only
- Product content mutations require product-level authorization

**Database Tables**:
- `organizations`: Parent company entities
- `business_units`: Divisions within organizations
- `user_org_assignments`: Links users to org/BU/product with job roles
- `user_system_roles`: System-wide role assignments
- `product_content_roles`: Product-specific content authoring roles
- `client_organizations`: External client tenants
- `client_users`: Client organization membership

### CMS Architecture (Reuse-First Design)
- **Principle**: Content modules and units are reusable and linked to products/paths via link tables.
- **Workflow States**: `draft`, `in_review`, `published`, `archived`
- **Learner Access**: Only published CMS content is visible in the Catalog and learning paths.
- **Advanced Features**: Rich Text Editor, Video Embed enhancements, Review Comments, Content Scheduling, Credential Rules Engine, Unit Prerequisites, and Media Content Blocks supporting various media types with Object Storage integration.

### Core Features
- **Assessment Engine**: Full quiz/exam functionality with scoring and results review.
- **Progress Tracking**: Unit and path-level tracking, auto-calculated from completions.
- **Credential Issuance**: Automatic certification and badge issuance based on rules.
- **Analytics**: Instructor and Admin dashboards with aggregated data, KPIs, and visualizations.
- **Grading**: Instructor interface for grading assessment attempts.
- **Taxonomy**: System for Skills, Topics, and Role Personas, with linking to content and catalog filtering.
- **Knowledge Base**: FAQs and Glossary terms integrated with units and a learner help center.
- **Audit Logging**: Tracks admin and system actions, and learner activities.
- **Bulk Operations**: Import/Export for users and enrollments.
- **Discussion Forums**: Learner collaboration system with forums, threads, replies, upvoting, and pinned/locked threads.
- **Full-Text Search**: Search across courses, products, and learning units with tabbed results interface.
- **Email Notifications**: SendGrid/Resend integration with queue system and templates for welcome, enrollment, completion, and credential notifications.
- **Content Versioning**: Track changes to CMS content with version history and snapshots.
- **PDF/CSV Exports**: Generate reports for user progress and analytics in PDF or CSV format.
- **Mobile Responsiveness**: CSS utilities for responsive design, touch-friendly controls, and safe area insets.
- **Password Security**: Bcrypt hashing for production-ready password security, including bulk imports.

### Gamification & Learning Experience Features (2026-01)
- **Badges Section**: Dashboard widget displaying earned badges with visual icons and colors
- **Leaderboard Widget**: Shows learner rankings with points, levels, and streaks
- **Learning Calendar**: Displays upcoming deadlines, scheduled events, and milestones
- **Time Spent Analytics**: Learning statistics including time tracked, streaks, and levels
- **Certificate Showcase**: Displays earned certificates with download/verification links
- **Content Format Breakdown**: Shows video/reading/quiz percentage breakdown on course details
- **Module Time Estimates**: Per-module duration and lesson count breakdowns
- **Skill Tags**: Displays skill/topic tags on catalog course cards with icons
- **Microlearning Badges**: Highlights short content (5-10 min) with "quick lesson" badges
- **Learner Notes & Highlights**: Full CRUD for notes, highlights, and bookmarks per lesson
- **Video Playback Speed**: Control playback speed from 0.5x to 2x for video content

### CMS-Based Learner Portal (2026-01)
- **CRITICAL**: CMS Console is the ONLY source of truth for ALL learning content
- **Dashboard**: Shows enrolled CMS Products with progress, KPIs, and learning stats
- **Catalog**: Displays ONLY published CMS Products with Topics taxonomy filtering
- **My Learning**: Shows enrolled products with status filters (All, In Progress, Not Started, Completed)
- **Product View**: Full product details with modules/units, enrollment button, and progress tracking
- **CMS Product Enrollments**: Database table (cms_product_enrollments) tracks learner-to-product enrollment and progress
- **Enrollment Status**: not_started | in_progress | completed | overdue
- **Types**: CMSProductWithProgress (for enrolled products), CMSProductWithFullContent (for product detail view)

### Catalog & Discovery Features (2026-01)
- **Most Popular Section**: Trending products with enrollment counts, displayed at top of catalog
- **Topics Filter**: Filter products by taxonomy topics
- **Recently Added Filter**: Sort products by newest first

### Interactive Simulation Suite - SimStudio (2026-01)
- **CMS Integration**: SimStudio is part of the CMS Console, allowing simulations to be linked to Learning Units
- **SimStudio Editor**: Visual editor for creating click-through training simulations (path: /cms/simstudio)
- **Multi-Step Scenarios**: Step sequencing with branching logic and customizable feedback
- **Hotspot System**: Visual hotspot placement on uploaded screenshots with multiple interaction types
- **Multi-Modal Inputs**: Full support for click, type, and drag-drop interactions
- **Drag-Drop Interactions**: Learners drag source hotspots (purple dashed border) to drop target hotspots (orange border) with visual feedback
- **MediaPicker Integration**: Screenshot uploads via object storage, media library selection, or external URLs
- **Simulation Player**: Interactive learner experience with real-time validation, hints, and touch/mouse drag support (path: /learn/simulations/:id)
- **Progress & Scoring**: Points-based scoring, passing thresholds, and attempt tracking
- **Analytics Dashboard**: Instructor view with click heatmaps, completion rates, and time tracking (path: /instructor/simulations/:id)
- **Gamification Integration**: Points and badge rewards for simulation completion
- **Unit Linking**: Simulations can be linked to CMS Units as either Practice Content or Graded Assessments
- **Completion Tracking**: Mandatory simulations must be passed before marking unit complete
- **Database Tables**: simulations, simulation_steps, simulation_hotspots (with drop_target_id), simulation_attempts, simulation_step_results, simulation_unit_links

## External Dependencies

### Database
- PostgreSQL
- Drizzle ORM
- connect-pg-simple (for session storage)

### UI/Component Libraries
- Radix UI primitives
- Embla Carousel
- Recharts (for data visualization)
- Lucide React (for icons)

### Form & Validation
- React Hook Form
- Zod
- drizzle-zod

### Development Tools
- Vite (frontend bundling)
- esbuild (server bundling)
- TypeScript
- Tailwind CSS