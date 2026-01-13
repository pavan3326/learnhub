-- ============================================================================
-- LearnHub LMS - Schema Additions & Corrections
-- ============================================================================
-- Run this AFTER schema.sql to add missing tables and apply corrections
-- ============================================================================
SET search_path TO learnhub;
-- ============================================================================
-- ADDITIONAL ENUMS
-- ============================================================================

CREATE TYPE activity_type AS ENUM (
    'lesson_started',
    'lesson_completed',
    'module_completed',
    'course_completed',
    'enrollment_created',
    'certificate_earned',
    'achievement_unlocked',
    'quiz_submitted',
    'assignment_submitted'
);

CREATE TYPE integration_provider AS ENUM (
    'strapi',
    'zoom',
    'teams',
    'slack',
    'google_calendar',
    'outlook',
    'scorm',
    'xapi',
    'sso_saml',
    'sso_oauth',
    'custom'
);

CREATE TYPE report_type AS ENUM (
    'user_progress',
    'cohort_summary',
    'course_analytics',
    'enrollment_report',
    'certificate_report',
    'audit_report',
    'custom'
);

CREATE TYPE report_status AS ENUM (
    'pending',
    'processing',
    'completed',
    'failed'
);

-- ============================================================================
-- CERTIFICATE ASSETS
-- Stores generated certificate files (PDF, images) for download
-- ============================================================================

CREATE TABLE certificate_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_id UUID NOT NULL REFERENCES certificates(id) ON DELETE CASCADE,
    file_type VARCHAR(50) NOT NULL DEFAULT 'pdf',
    file_name VARCHAR(255) NOT NULL,
    file_path TEXT NOT NULL,
    file_size_bytes BIGINT,
    mime_type VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
    verification_url TEXT,
    verification_code VARCHAR(100) UNIQUE,
    is_primary BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT certificate_asset_unique UNIQUE (certificate_id, file_type, is_primary)
);

CREATE INDEX idx_certificate_assets_certificate ON certificate_assets(certificate_id);
CREATE INDEX idx_certificate_assets_verification ON certificate_assets(verification_code);

-- ============================================================================
-- INSTRUCTOR ANNOUNCEMENTS
-- Announcements posted by instructors to cohorts or courses
-- ============================================================================

CREATE TABLE instructor_announcements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    instructor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    cohort_id UUID REFERENCES cohorts(id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    content_html TEXT,
    is_pinned BOOLEAN NOT NULL DEFAULT false,
    is_published BOOLEAN NOT NULL DEFAULT true,
    priority INTEGER NOT NULL DEFAULT 0,
    published_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT announcement_target CHECK (cohort_id IS NOT NULL OR course_id IS NOT NULL)
);

CREATE INDEX idx_announcements_instructor ON instructor_announcements(instructor_id);
CREATE INDEX idx_announcements_cohort ON instructor_announcements(cohort_id);
CREATE INDEX idx_announcements_course ON instructor_announcements(course_id);
CREATE INDEX idx_announcements_published ON instructor_announcements(published_at DESC) 
    WHERE is_published = true;

-- NOTE: Removed the problematic index with NOW() in predicate
-- Instead, we'll create a simpler index and use query conditions
CREATE INDEX idx_announcements_expires ON instructor_announcements(expires_at) 
    WHERE is_published = true;

-- Trigger for updated_at
CREATE TRIGGER update_announcements_updated_at
    BEFORE UPDATE ON instructor_announcements
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- ANNOUNCEMENT READS
-- Track which users have read which announcements
-- ============================================================================

CREATE TABLE announcement_reads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    announcement_id UUID NOT NULL REFERENCES instructor_announcements(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    read_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT announcement_read_unique UNIQUE (announcement_id, user_id)
);

CREATE INDEX idx_announcement_reads_announcement ON announcement_reads(announcement_id);
CREATE INDEX idx_announcement_reads_user ON announcement_reads(user_id);

-- ============================================================================
-- SYSTEM SETTINGS
-- Application-wide configuration settings
-- ============================================================================

CREATE TABLE system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key VARCHAR(100) NOT NULL UNIQUE,
    setting_value JSONB NOT NULL DEFAULT '{}',
    setting_type VARCHAR(50) NOT NULL DEFAULT 'string',
    category VARCHAR(100) NOT NULL DEFAULT 'general',
    description TEXT,
    is_sensitive BOOLEAN NOT NULL DEFAULT false,
    is_editable BOOLEAN NOT NULL DEFAULT true,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_system_settings_key ON system_settings(setting_key);
CREATE INDEX idx_system_settings_category ON system_settings(category);

-- Trigger for updated_at
CREATE TRIGGER update_system_settings_updated_at
    BEFORE UPDATE ON system_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Default system settings
INSERT INTO system_settings (setting_key, setting_value, category, description) VALUES
    ('site_name', '"LearnHub LMS"', 'branding', 'Application display name'),
    ('site_logo_url', '""', 'branding', 'Logo URL for the application'),
    ('primary_color', '"#3B82F6"', 'branding', 'Primary theme color'),
    ('allow_self_registration', 'true', 'registration', 'Allow users to register themselves'),
    ('default_user_role', '"learner"', 'registration', 'Default role for new users'),
    ('require_email_verification', 'true', 'registration', 'Require email verification for new accounts'),
    ('session_timeout_minutes', '60', 'security', 'Session timeout in minutes'),
    ('max_login_attempts', '5', 'security', 'Maximum failed login attempts before lockout'),
    ('password_min_length', '8', 'security', 'Minimum password length'),
    ('enable_notifications', 'true', 'notifications', 'Enable in-app notifications'),
    ('enable_email_notifications', 'true', 'notifications', 'Enable email notifications'),
    ('certificate_auto_issue', 'true', 'certificates', 'Auto-issue certificates on course completion'),
    ('strapi_sync_enabled', 'true', 'integrations', 'Enable Strapi content synchronization'),
    ('strapi_sync_interval_minutes', '15', 'integrations', 'Strapi sync interval in minutes')
ON CONFLICT (setting_key) DO NOTHING;

-- ============================================================================
-- INTEGRATION SETTINGS
-- Configuration for third-party integrations
-- ============================================================================

CREATE TABLE integration_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    provider integration_provider NOT NULL,
    description TEXT,
    is_enabled BOOLEAN NOT NULL DEFAULT false,
    config JSONB NOT NULL DEFAULT '{}',
    credentials JSONB DEFAULT '{}',
    webhook_url TEXT,
    webhook_secret VARCHAR(255),
    last_sync_at TIMESTAMP WITH TIME ZONE,
    last_sync_status VARCHAR(50),
    last_error TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT integration_name_unique UNIQUE (name)
);

CREATE INDEX idx_integration_settings_provider ON integration_settings(provider);
CREATE INDEX idx_integration_settings_enabled ON integration_settings(is_enabled);

-- Trigger for updated_at
CREATE TRIGGER update_integration_settings_updated_at
    BEFORE UPDATE ON integration_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Default Strapi integration
INSERT INTO integration_settings (name, provider, description, is_enabled, config) VALUES
    ('Strapi CMS', 'strapi', 'Content management system for courses, modules, and lessons', true, 
     '{"api_url": "", "content_types": ["courses", "modules", "lessons"]}')
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- INTEGRATION LOGS
-- Logs for integration sync operations and errors
-- ============================================================================

CREATE TABLE integration_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    integration_id UUID NOT NULL REFERENCES integration_settings(id) ON DELETE CASCADE,
    operation VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'success',
    request_data JSONB,
    response_data JSONB,
    error_message TEXT,
    error_stack TEXT,
    duration_ms INTEGER,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_integration_logs_integration ON integration_logs(integration_id);
CREATE INDEX idx_integration_logs_status ON integration_logs(status);
CREATE INDEX idx_integration_logs_created ON integration_logs(created_at DESC);

-- Partition or cleanup old logs (retention policy)
-- Consider adding a scheduled job to delete logs older than 30 days

-- ============================================================================
-- ACTIVITY FEED
-- Tracks learner activities for instructor dashboard
-- ============================================================================

CREATE TABLE activity_feed (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    activity_type activity_type NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID,
    entity_name VARCHAR(255),
    course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    cohort_id UUID REFERENCES cohorts(id) ON DELETE SET NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activity_feed_user ON activity_feed(user_id);
CREATE INDEX idx_activity_feed_type ON activity_feed(activity_type);
CREATE INDEX idx_activity_feed_course ON activity_feed(course_id);
CREATE INDEX idx_activity_feed_cohort ON activity_feed(cohort_id);
CREATE INDEX idx_activity_feed_created ON activity_feed(created_at DESC);
-- NOTE: Removed the problematic index with NOW() in predicate
-- Instead, create a simpler index on created_at for the past 30 days queries
-- You'll need to handle the date filtering in your queries

-- ============================================================================
-- REPORT RUNS
-- Scheduled and on-demand report generation
-- ============================================================================

CREATE TABLE report_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    report_type report_type NOT NULL,
    query_config JSONB NOT NULL DEFAULT '{}',
    filters JSONB DEFAULT '{}',
    columns JSONB DEFAULT '[]',
    schedule_cron VARCHAR(100),
    is_scheduled BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_report_definitions_type ON report_definitions(report_type);
CREATE INDEX idx_report_definitions_active ON report_definitions(is_active);

CREATE TABLE report_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_definition_id UUID REFERENCES report_definitions(id) ON DELETE SET NULL,
    report_type report_type NOT NULL,
    report_name VARCHAR(255) NOT NULL,
    status report_status NOT NULL DEFAULT 'pending',
    parameters JSONB DEFAULT '{}',
    result_summary JSONB DEFAULT '{}',
    row_count INTEGER,
    file_path TEXT,
    file_size_bytes BIGINT,
    error_message TEXT,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    requested_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_report_runs_definition ON report_runs(report_definition_id);
CREATE INDEX idx_report_runs_status ON report_runs(status);
CREATE INDEX idx_report_runs_requested_by ON report_runs(requested_by);
CREATE INDEX idx_report_runs_created ON report_runs(created_at DESC);

-- Trigger for updated_at on report_definitions
CREATE TRIGGER update_report_definitions_updated_at
    BEFORE UPDATE ON report_definitions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- COHORT SCHEDULING (Optional enhancement for instructor-led cohorts)
-- Meeting and scheduling information for cohorts
-- ============================================================================

CREATE TABLE cohort_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cohort_id UUID NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    meeting_url TEXT,
    meeting_platform VARCHAR(50),
    timezone VARCHAR(50) NOT NULL DEFAULT 'UTC',
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    is_recurring BOOLEAN NOT NULL DEFAULT false,
    recurrence_rule VARCHAR(255),
    location TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cohort_schedules_cohort ON cohort_schedules(cohort_id);
CREATE INDEX idx_cohort_schedules_time ON cohort_schedules(start_time);

-- Trigger for updated_at
CREATE TRIGGER update_cohort_schedules_updated_at
    BEFORE UPDATE ON cohort_schedules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SCHEMA CORRECTIONS - ALTER EXISTING TABLES
-- ============================================================================

-- Add column aliases via views or rename for frontend compatibility
-- Option 1: Add computed columns (PostgreSQL 12+ generated columns)
-- Option 2: Create views with aliased columns

-- View with aliased course fields for frontend compatibility
CREATE OR REPLACE VIEW v_courses_frontend AS
SELECT 
    id,
    strapi_id,
    title,
    description,
    category,
    thumbnail_url,
    duration_minutes,
    difficulty_level AS level,
    enrollment_mode AS "enrollmentMode",
    is_published AS "isEnabled",
    is_featured,
    created_at,
    updated_at
FROM courses;

-- Add missing columns to existing tables if needed
DO $$ 
BEGIN
    -- Add columns to courses table
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'courses' AND column_name = 'instructor_id') THEN
        ALTER TABLE courses ADD COLUMN instructor_id UUID REFERENCES users(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'courses' AND column_name = 'tags') THEN
        ALTER TABLE courses ADD COLUMN tags TEXT[] DEFAULT '{}';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'courses' AND column_name = 'learning_objectives') THEN
        ALTER TABLE courses ADD COLUMN learning_objectives TEXT[] DEFAULT '{}';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'courses' AND column_name = 'target_audience') THEN
        ALTER TABLE courses ADD COLUMN target_audience TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'courses' AND column_name = 'estimated_completion_hours') THEN
        ALTER TABLE courses ADD COLUMN estimated_completion_hours DECIMAL(5,2);
    END IF;

    -- Add columns to cohorts table
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'cohorts' AND column_name = 'timezone') THEN
        ALTER TABLE cohorts ADD COLUMN timezone VARCHAR(50) DEFAULT 'UTC';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'cohorts' AND column_name = 'meeting_link') THEN
        ALTER TABLE cohorts ADD COLUMN meeting_link TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'cohorts' AND column_name = 'welcome_message') THEN
        ALTER TABLE cohorts ADD COLUMN welcome_message TEXT;
    END IF;

    -- Add columns to enrollments table
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'enrollments' AND column_name = 'score') THEN
        ALTER TABLE enrollments ADD COLUMN score DECIMAL(5,2);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'enrollments' AND column_name = 'grade') THEN
        ALTER TABLE enrollments ADD COLUMN grade VARCHAR(10);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'enrollments' AND column_name = 'feedback') THEN
        ALTER TABLE enrollments ADD COLUMN feedback TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'enrollments' AND column_name = 'instructor_notes') THEN
        ALTER TABLE enrollments ADD COLUMN instructor_notes TEXT;
    END IF;

    -- Add columns to lessons table
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'lessons' AND column_name = 'video_url') THEN
        ALTER TABLE lessons ADD COLUMN video_url TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'lessons' AND column_name = 'thumbnail_url') THEN
        ALTER TABLE lessons ADD COLUMN thumbnail_url TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'lessons' AND column_name = 'transcript') THEN
        ALTER TABLE lessons ADD COLUMN transcript TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'lessons' AND column_name = 'resources') THEN
        ALTER TABLE lessons ADD COLUMN resources JSONB DEFAULT '[]';
    END IF;
END $$;

-- ============================================================================
-- ADDITIONAL VIEWS FOR REPORTING
-- ============================================================================

-- Instructor-specific course analytics
CREATE OR REPLACE VIEW v_instructor_course_analytics AS
SELECT 
    c.id AS course_id,
    c.title,
    c.instructor_id,
    u.name AS instructor_name,
    COUNT(DISTINCT e.id) AS total_enrollments,
    COUNT(DISTINCT e.id) FILTER (WHERE e.status = 'completed') AS completions,
    COUNT(DISTINCT e.id) FILTER (WHERE e.status = 'in_progress') AS in_progress,
    ROUND(AVG(e.progress), 2) AS avg_progress,
    ROUND(
        (COUNT(DISTINCT e.id) FILTER (WHERE e.status = 'completed')::DECIMAL / 
        NULLIF(COUNT(DISTINCT e.id), 0)) * 100, 2
    ) AS completion_rate
FROM courses c
LEFT JOIN users u ON c.instructor_id = u.id
LEFT JOIN enrollments e ON c.id = e.course_id
GROUP BY c.id, c.title, c.instructor_id, u.name;

-- Activity feed summary for instructors
CREATE OR REPLACE VIEW v_instructor_activity_summary AS
SELECT 
    af.cohort_id,
    c.name AS cohort_name,
    DATE(af.created_at) AS activity_date,
    af.activity_type,
    COUNT(*) AS activity_count,
    COUNT(DISTINCT af.user_id) AS unique_users
FROM activity_feed af
JOIN cohorts c ON af.cohort_id = c.id
WHERE af.created_at > NOW() - INTERVAL '7 days'
GROUP BY af.cohort_id, c.name, DATE(af.created_at), af.activity_type
ORDER BY activity_date DESC, activity_count DESC;

-- Learner leaderboard by cohort
CREATE OR REPLACE VIEW v_cohort_leaderboard AS
SELECT 
    cm.cohort_id,
    cm.user_id,
    u.name AS learner_name,
    u.avatar_url,
    COUNT(DISTINCT CASE WHEN e.status = 'completed' THEN e.id END) AS courses_completed,
    COALESCE(SUM(ua.points), 0) AS total_points,
    COUNT(DISTINCT ua.achievement_id) AS achievements_earned,
    ROUND(AVG(e.progress), 2) AS avg_progress
FROM cohort_members cm
JOIN users u ON cm.user_id = u.id
LEFT JOIN enrollments e ON cm.user_id = e.user_id
LEFT JOIN (
    SELECT ua.user_id, ua.achievement_id, a.points
    FROM user_achievements ua
    JOIN achievements a ON ua.achievement_id = a.id
) ua ON cm.user_id = ua.user_id
GROUP BY cm.cohort_id, cm.user_id, u.name, u.avatar_url
ORDER BY total_points DESC, courses_completed DESC;

-- ============================================================================
-- FUNCTIONS FOR ACTIVITY TRACKING
-- ============================================================================

-- Function to log activity when lesson progress changes
CREATE OR REPLACE FUNCTION log_lesson_activity()
RETURNS TRIGGER AS $$
BEGIN
    -- Log lesson started
    IF OLD.status = 'not_started' AND NEW.status = 'in_progress' THEN
        INSERT INTO activity_feed (user_id, activity_type, entity_type, entity_id, entity_name, course_id, cohort_id)
        SELECT 
            NEW.user_id,
            'lesson_started',
            'lesson',
            NEW.lesson_id,
            l.title,
            m.course_id,
            e.cohort_id
        FROM lessons l
        JOIN modules m ON l.module_id = m.id
        JOIN enrollments e ON e.course_id = m.course_id AND e.user_id = NEW.user_id
        WHERE l.id = NEW.lesson_id
        LIMIT 1;
    END IF;

    -- Log lesson completed
    IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
        INSERT INTO activity_feed (user_id, activity_type, entity_type, entity_id, entity_name, course_id, cohort_id)
        SELECT 
            NEW.user_id,
            'lesson_completed',
            'lesson',
            NEW.lesson_id,
            l.title,
            m.course_id,
            e.cohort_id
        FROM lessons l
        JOIN modules m ON l.module_id = m.id
        JOIN enrollments e ON e.course_id = m.course_id AND e.user_id = NEW.user_id
        WHERE l.id = NEW.lesson_id
        LIMIT 1;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Only create the trigger if the table exists
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'learnhub' AND table_name = 'lesson_progress') THEN
        -- Drop existing trigger if it exists
        DROP TRIGGER IF EXISTS trigger_log_lesson_activity ON lesson_progress;

        -- Create the trigger
        CREATE TRIGGER trigger_log_lesson_activity
            AFTER UPDATE ON lesson_progress
            FOR EACH ROW EXECUTE FUNCTION log_lesson_activity();
    END IF;
END $$;

-- Function to log activity when enrollment status changes
CREATE OR REPLACE FUNCTION log_enrollment_activity()
RETURNS TRIGGER AS $$
BEGIN
    -- Log course completed
    IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
        INSERT INTO activity_feed (user_id, activity_type, entity_type, entity_id, entity_name, course_id, cohort_id)
        SELECT 
            NEW.user_id,
            'course_completed',
            'course',
            NEW.course_id,
            c.title,
            NEW.course_id,
            NEW.cohort_id
        FROM courses c
        WHERE c.id = NEW.course_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Only create the trigger if the table exists
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'learnhub' AND table_name = 'enrollments') THEN
        -- Drop existing trigger if it exists
        DROP TRIGGER IF EXISTS trigger_log_enrollment_activity ON enrollments;

        -- Create the trigger
        CREATE TRIGGER trigger_log_enrollment_activity
            AFTER UPDATE ON enrollments
            FOR EACH ROW EXECUTE FUNCTION log_enrollment_activity();
    END IF;
END $$;

-- ============================================================================
-- VERIFICATION
-- ============================================================================

DO $$
DECLARE
    table_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO table_count 
    FROM information_schema.tables 
    WHERE table_schema = 'learnhub' AND table_type = 'BASE TABLE';

    RAISE NOTICE 'Schema additions complete. Total tables in learnhub schema: %', table_count;
END $$;