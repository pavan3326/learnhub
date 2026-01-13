# LearnHub LMS - Database Scripts

## Overview

This directory contains PostgreSQL database scripts for the LearnHub LMS. The LMS is designed to work with **Strapi CMS** for content management while storing all user-related and learning progress data in PostgreSQL.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        LearnHub LMS                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────┐      ┌─────────────────────────────┐  │
│  │     Strapi CMS      │      │     PostgreSQL (LMS)        │  │
│  │                     │      │                             │  │
│  │  • Course Content   │◄────►│  • Users & Authentication   │  │
│  │  • Modules          │      │  • Enrollments              │  │
│  │  • Lessons          │      │  • Progress Tracking        │  │
│  │  • Rich Media       │      │  • Cohorts                  │  │
│  │  • Assessments      │      │  • Certificates             │  │
│  │                     │      │  • Notifications            │  │
│  └─────────────────────┘      │  • Audit Logs               │  │
│                               └─────────────────────────────┘  │
│                                                                 │
│  The LMS stores Strapi content IDs (strapi_id) to link         │
│  courses, modules, and lessons to their rich content.          │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Files

| File | Description |
|------|-------------|
| `schema.sql` | Complete database schema with tables, indexes, triggers, and views |
| `seed.sql` | Sample data for development and testing |
| `migrations/` | Database migrations (use with Drizzle or similar tool) |

## Database Schema

### Core Tables

#### Users & Authentication
- `users` - User accounts with roles (learner, instructor, admin)
- `user_sessions` - Session management for authentication

#### Content References (Strapi Integration)
- `courses` - Course metadata with `strapi_id` reference
- `modules` - Module metadata with `strapi_id` reference
- `lessons` - Lesson metadata with `strapi_id` reference
- `course_prerequisites` - Course dependency relationships

#### Cohorts & Groups
- `cohorts` - Learning cohorts/groups
- `cohort_members` - Learners assigned to cohorts
- `cohort_instructors` - Instructors assigned to cohorts
- `cohort_courses` - Courses assigned to cohorts

#### Learning Progress
- `enrollments` - User course enrollments with status and progress
- `module_progress` - Per-module progress tracking
- `lesson_progress` - Per-lesson progress with time tracking

#### Credentials & Achievements
- `certificates` - Issued certificates with unique numbers
- `achievements` - Badge/achievement definitions
- `user_achievements` - Earned achievements

#### System
- `notifications` - User notifications
- `audit_log` - Activity audit trail
- `strapi_sync_log` - Strapi content synchronization log

## Quick Start

### 1. Create Database

```bash
# Create a new PostgreSQL database
createdb learnhub_lms

# Or using psql
psql -c "CREATE DATABASE learnhub_lms;"
```

### 2. Run Schema Script

```bash
psql -d learnhub_lms -f database/schema.sql
```

### 3. Load Seed Data (Development Only)

```bash
psql -d learnhub_lms -f database/seed.sql
```

## Strapi Integration

### Setting Up Strapi Content Types

Create the following content types in Strapi:

#### Course Content Type
```json
{
  "singularName": "course",
  "pluralName": "courses",
  "attributes": {
    "title": { "type": "string", "required": true },
    "description": { "type": "richtext" },
    "category": { "type": "string" },
    "thumbnail": { "type": "media" },
    "modules": { "type": "relation", "relation": "oneToMany", "target": "api::module.module" }
  }
}
```

#### Module Content Type
```json
{
  "singularName": "module",
  "pluralName": "modules",
  "attributes": {
    "title": { "type": "string", "required": true },
    "description": { "type": "richtext" },
    "lessons": { "type": "relation", "relation": "oneToMany", "target": "api::lesson.lesson" }
  }
}
```

#### Lesson Content Type
```json
{
  "singularName": "lesson",
  "pluralName": "lessons",
  "attributes": {
    "title": { "type": "string", "required": true },
    "content": { "type": "richtext" },
    "video": { "type": "media" },
    "attachments": { "type": "media", "multiple": true }
  }
}
```

### Syncing Strapi Content to LMS

When content is created/updated in Strapi, sync it to the LMS database:

```sql
-- Insert or update a course from Strapi
INSERT INTO courses (strapi_id, title, description, category, duration_minutes, is_published)
VALUES (1001, 'Course Title', 'Description', 'Category', 180, true)
ON CONFLICT (strapi_id) 
DO UPDATE SET 
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    updated_at = NOW();
```

## Demo Credentials

After running seed data:

| Role | Username | Password | Email |
|------|----------|----------|-------|
| Admin | demo_admin | demo123 | admin@example.com |
| Instructor | demo_instructor | demo123 | instructor@example.com |
| Learner | demo_learner | demo123 | learner@example.com |

## Key Features

### Automatic Progress Calculation
The `update_enrollment_progress()` trigger automatically calculates and updates enrollment progress when lesson progress changes.

### Certificate Number Generation
Certificates automatically receive unique numbers in the format: `CERT-YYYYMMDD-XXXXXXXX`

### Audit Logging
All significant changes can be logged to `audit_log` for compliance and troubleshooting.

### Reporting Views
Pre-built views for common reports:
- `v_user_enrollment_summary` - User learning statistics
- `v_cohort_progress_summary` - Cohort progress overview
- `v_course_analytics` - Course performance metrics

## Environment Variables

Configure these environment variables for database connection:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/learnhub_lms
STRAPI_URL=http://localhost:1337
STRAPI_API_TOKEN=your-strapi-api-token
```

## Migrations

For production deployments, use a migration tool:

```bash
# Using Drizzle
npm run db:generate
npm run db:push

# Or create manual migration files
# database/migrations/001_initial_schema.sql
# database/migrations/002_add_achievements.sql
```

## Backup & Restore

```bash
# Backup
pg_dump -d learnhub_lms > backup_$(date +%Y%m%d).sql

# Restore
psql -d learnhub_lms < backup_20240115.sql
```
