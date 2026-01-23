# LearnHub LMS

## Overview
LearnHub is an enterprise Learning Management System (LMS) designed to manage and deliver educational content. It supports three distinct user roles: learner, instructor, and administrator, each with tailored dashboards and navigation. The system facilitates comprehensive course management, module and lesson delivery, cohort organization, enrollment tracking, and learning progress monitoring. A key feature is its robust, reuse-first enterprise Content Management System (CMS) supporting various content types, sophisticated content linking, and a flexible credentialing system including certifications and badges. The platform also includes advanced analytics, a media library, learner-facing features like learning paths and an assessment engine, and a help center. The business vision is to provide a comprehensive, scalable, and intuitive learning platform capable of supporting diverse educational needs and fostering continuous learning.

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
- **Database**: PostgreSQL (External)
- **Schema**: `shared/schema.ts` for table definitions and Zod validation
- **Migrations**: Drizzle Kit (`db:push`)

### Key Features
- **User Roles**: Learner, Instructor, Administrator with role-based UI and multi-role access control.
- **Content Management System (CMS)**: Reuse-first design with hierarchical content (Courses, Modules, Lessons), workflow states (draft, in_review, published, archived), advanced features like Rich Text Editor, video embeds, content scheduling, and versioning.
- **Learner Portal**: Dashboard, Catalog, Course Viewer, Learning Paths, Forums, Search, Help Center. Driven entirely by published CMS content.
- **Instructor Console**: Dashboard, Cohort Management, Learner Progress, Grading, Analytics.
- **Admin Console**: User/Course/Cohort Management, CMS Content Management, Media Library, Audit Logs, Analytics, Bulk Operations, Organizational Management (Organizations, Business Units, System Roles, Content Roles).
- **Assessment Engine**: Full quiz/exam functionality with scoring.
- **Progress Tracking**: Unit and path-level tracking, auto-calculated.
- **Credential Issuance**: Automatic certification and badge issuance.
- **Analytics**: Instructor and Admin dashboards with KPIs and visualizations.
- **Gamification**: Badges, Leaderboard, Learning Calendar, Time Spent Analytics.
- **Interactive Simulation Suite (SimStudio)**: CMS-integrated editor for creating multi-step, interactive simulations with hot-spots and drag-drop, linked to learning units as practice or graded assessments.
- **Discussion Forums**: Collaboration system with threads, replies, upvoting.
- **Full-Text Search**: Across courses, products, and learning units.
- **Email Notifications**: Template-based notifications (SendGrid/Resend integration).
- **Security**: Bcrypt hashing for passwords.
- **Mobile Responsiveness**: Responsive design with touch-friendly controls.

### Access Control & Entitlements
- **Multi-Role System**: Users can have multiple concurrent roles (System Roles, Product Content Roles, Job Roles).
- **Organizational Hierarchy**: Organizations → Business Units → Products.
- **Authorization**: Backend enforced via `requireAuth`, `requireSystemRole`, `requireProductAuthorization` middlewares.

### Role-Based Entitlements System (shared/entitlements.ts)
- **System Roles**: admin (super admin), bu_admin (BU-scoped admin), author, instructor, learner, client_admin, client_learner
- **Data Scope**: global (super admin sees all), bu (BU admin/author sees their BU only), own (user's content roles only)
- **Menu Entitlements**: Role-based visibility of admin/CMS/instructor/learner menus
- **Console Access**: Role-based access to Admin Console, CMS Console, Instructor Console, Learner Portal
- **BU-Level Data Isolation**: Admin/CMS API routes filter data based on user's BU assignment
- **Multi-Role Aggregation**: Users with multiple roles get combined entitlements (most permissive access)

## External Dependencies

### Database
- PostgreSQL (external, not Replit's internal database)
- Drizzle ORM
- connect-pg-simple

**IMPORTANT: External Database Schema Management**
- The application connects to an external PostgreSQL database at 34.46.225.176:5432/click_analytics using the `learnhub` schema
- Connection uses individual env vars: DATABASE_HOST, DATABASE_PORT, DATABASE_NAME, DATABASE_USERNAME, DATABASE_PASSWORD, DATABASE_SCHEMA
- The `DATABASE_URL` secret points to Replit's internal database (NOT the external one)
- `drizzle-kit push` does NOT sync to the external database automatically
- Schema changes must be applied manually via SQL on the external database
- When adding new tables/columns in shared/schema.ts, generate corresponding SQL and run it on the external database

### UI/Component Libraries
- Radix UI
- Embla Carousel
- Recharts
- Lucide React

### Form & Validation
- React Hook Form
- Zod
- drizzle-zod

### Development Tools
- Vite
- esbuild
- TypeScript
- Tailwind CSS

### Communication/Messaging
- SendGrid/Resend (for email notifications)

### Object Storage (Multi-Backend Support)
The application supports multiple storage backends for file uploads. Set `STORAGE_PROVIDER` environment variable:

| Provider | Value | Configuration File | Required Env Vars |
|----------|-------|-------------------|-------------------|
| Replit (default) | `replit` | Auto-configured | `PUBLIC_OBJECT_SEARCH_PATHS`, `PRIVATE_OBJECT_DIR` |
| Google Cloud Storage | `gcs` | Service account JSON | `GCS_PROJECT_ID`, `GCS_KEY_FILE`, `GCS_BUCKET_NAME` |
| AWS S3 | `s3` | AWS credentials | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `S3_BUCKET_NAME` |
| Local Filesystem | `local` | N/A | `LOCAL_STORAGE_PATH`, `LOCAL_STORAGE_URL` |

For AWS S3, install: `npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner` and uncomment code in `objectStorage.ts`.

See `LOCAL_SETUP.md` for complete local development instructions.