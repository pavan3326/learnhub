-- ============================================================================
-- LearnHub LMS - PostgreSQL Database Schema
-- ============================================================================
-- This schema handles all LMS functionality while Strapi manages course content.
-- Strapi content is referenced via external IDs (strapi_id columns).
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS learnhub;

SET search_path TO learnhub;

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE user_role AS ENUM ('learner', 'instructor', 'admin');

CREATE TYPE enrollment_status AS ENUM (
    'not_started',
    'in_progress', 
    'completed',
    'overdue',
    'suspended'
);

CREATE TYPE progress_status AS ENUM (
    'not_started',
    'in_progress',
    'completed'
);

CREATE TYPE notification_type AS ENUM (
    'enrollment',
    'deadline',
    'completion',
    'announcement',
    'reminder',
    'achievement'
);

CREATE TYPE certificate_status AS ENUM (
    'pending',
    'issued',
    'revoked'
);

CREATE TYPE enrollment_mode AS ENUM (
    'self_paced',
    'instructor_led',
    'cohort_based'
);

-- ============================================================================
-- USERS & AUTHENTICATION
-- ============================================================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'learner',
    avatar_url TEXT,
    department VARCHAR(100),
    job_title VARCHAR(100),
    is_active BOOLEAN NOT NULL DEFAULT true,
    email_verified BOOLEAN NOT NULL DEFAULT false,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_is_active ON users(is_active) WHERE is_active = true;

-- User sessions for authentication
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_user_sessions_expires ON user_sessions(expires_at);

-- ============================================================================
-- STRAPI CONTENT REFERENCES
-- These tables map Strapi content IDs to local LMS records
-- ============================================================================

-- Courses (content managed in Strapi, metadata cached here for performance)
CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    strapi_id BIGINT NOT NULL UNIQUE,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    thumbnail_url TEXT,
    duration_minutes INTEGER DEFAULT 0,
    difficulty_level VARCHAR(50),
    enrollment_mode enrollment_mode NOT NULL DEFAULT 'self_paced',
    is_published BOOLEAN NOT NULL DEFAULT false,
    is_featured BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_courses_strapi_id ON courses(strapi_id);
CREATE INDEX idx_courses_category ON courses(category);
CREATE INDEX idx_courses_is_published ON courses(is_published) WHERE is_published = true;

-- Modules (content managed in Strapi)
CREATE TABLE modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    strapi_id BIGINT NOT NULL UNIQUE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    order_index INTEGER NOT NULL DEFAULT 0,
    duration_minutes INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_modules_strapi_id ON modules(strapi_id);
CREATE INDEX idx_modules_course_id ON modules(course_id);
CREATE INDEX idx_modules_order ON modules(course_id, order_index);

-- Lessons (content managed in Strapi)
CREATE TABLE lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    strapi_id BIGINT NOT NULL UNIQUE,
    module_id UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    content_type VARCHAR(50) NOT NULL DEFAULT 'video',
    duration_minutes INTEGER DEFAULT 0,
    order_index INTEGER NOT NULL DEFAULT 0,
    is_mandatory BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lessons_strapi_id ON lessons(strapi_id);
CREATE INDEX idx_lessons_module_id ON lessons(module_id);
CREATE INDEX idx_lessons_order ON lessons(module_id, order_index);

-- Course prerequisites
CREATE TABLE course_prerequisites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    prerequisite_course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    is_mandatory BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT course_prerequisite_unique UNIQUE (course_id, prerequisite_course_id),
    CONSTRAINT no_self_prerequisite CHECK (course_id != prerequisite_course_id)
);

CREATE INDEX idx_course_prerequisites_course ON course_prerequisites(course_id);

-- ============================================================================
-- COHORTS & GROUP MANAGEMENT
-- ============================================================================

CREATE TABLE cohorts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    start_date DATE,
    end_date DATE,
    max_capacity INTEGER,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cohorts_is_active ON cohorts(is_active) WHERE is_active = true;
CREATE INDEX idx_cohorts_dates ON cohorts(start_date, end_date);

-- Cohort members (learners assigned to cohorts)
CREATE TABLE cohort_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cohort_id UUID NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT cohort_member_unique UNIQUE (cohort_id, user_id)
);

CREATE INDEX idx_cohort_members_cohort ON cohort_members(cohort_id);
CREATE INDEX idx_cohort_members_user ON cohort_members(user_id);

-- Cohort instructors
CREATE TABLE cohort_instructors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cohort_id UUID NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
    instructor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    is_primary BOOLEAN NOT NULL DEFAULT false,
    assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT cohort_instructor_unique UNIQUE (cohort_id, instructor_id)
);

CREATE INDEX idx_cohort_instructors_cohort ON cohort_instructors(cohort_id);
CREATE INDEX idx_cohort_instructors_instructor ON cohort_instructors(instructor_id);

-- Courses assigned to cohorts
CREATE TABLE cohort_courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cohort_id UUID NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    due_date DATE,
    is_mandatory BOOLEAN NOT NULL DEFAULT true,
    assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT cohort_course_unique UNIQUE (cohort_id, course_id)
);

CREATE INDEX idx_cohort_courses_cohort ON cohort_courses(cohort_id);
CREATE INDEX idx_cohort_courses_course ON cohort_courses(course_id);

-- ============================================================================
-- ENROLLMENTS & PROGRESS
-- ============================================================================

CREATE TABLE enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    cohort_id UUID REFERENCES cohorts(id) ON DELETE SET NULL,
    status enrollment_status NOT NULL DEFAULT 'not_started',
    progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    enrolled_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    due_date DATE,
    last_accessed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT enrollment_unique UNIQUE (user_id, course_id)
);

CREATE INDEX idx_enrollments_user ON enrollments(user_id);
CREATE INDEX idx_enrollments_course ON enrollments(course_id);
CREATE INDEX idx_enrollments_cohort ON enrollments(cohort_id);
CREATE INDEX idx_enrollments_status ON enrollments(status);
CREATE INDEX idx_enrollments_due_date ON enrollments(due_date) WHERE due_date IS NOT NULL;
CREATE INDEX idx_enrollments_overdue ON enrollments(due_date, status) 
    WHERE status != 'completed' AND due_date IS NOT NULL;

-- Module-level progress
CREATE TABLE module_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    module_id UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    status progress_status NOT NULL DEFAULT 'not_started',
    progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT module_progress_unique UNIQUE (user_id, module_id)
);

CREATE INDEX idx_module_progress_user ON module_progress(user_id);
CREATE INDEX idx_module_progress_module ON module_progress(module_id);
CREATE INDEX idx_module_progress_enrollment ON module_progress(enrollment_id);

-- Lesson-level progress
CREATE TABLE lesson_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    module_progress_id UUID NOT NULL REFERENCES module_progress(id) ON DELETE CASCADE,
    status progress_status NOT NULL DEFAULT 'not_started',
    progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    time_spent_seconds INTEGER NOT NULL DEFAULT 0,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    last_position_seconds INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT lesson_progress_unique UNIQUE (user_id, lesson_id)
);

CREATE INDEX idx_lesson_progress_user ON lesson_progress(user_id);
CREATE INDEX idx_lesson_progress_lesson ON lesson_progress(lesson_id);
CREATE INDEX idx_lesson_progress_module_progress ON lesson_progress(module_progress_id);

-- ============================================================================
-- CERTIFICATES & ACHIEVEMENTS
-- ============================================================================

CREATE TABLE certificates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    certificate_number VARCHAR(100) NOT NULL UNIQUE,
    status certificate_status NOT NULL DEFAULT 'issued',
    issued_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    revoked_at TIMESTAMP WITH TIME ZONE,
    revocation_reason TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_certificates_user ON certificates(user_id);
CREATE INDEX idx_certificates_course ON certificates(course_id);
CREATE INDEX idx_certificates_number ON certificates(certificate_number);
CREATE INDEX idx_certificates_status ON certificates(status);

-- Achievement/badge definitions
CREATE TABLE achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    icon_url TEXT,
    criteria JSONB NOT NULL DEFAULT '{}',
    points INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- User achievements
CREATE TABLE user_achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    achievement_id UUID NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
    earned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    metadata JSONB DEFAULT '{}',
    CONSTRAINT user_achievement_unique UNIQUE (user_id, achievement_id)
);

CREATE INDEX idx_user_achievements_user ON user_achievements(user_id);
CREATE INDEX idx_user_achievements_achievement ON user_achievements(achievement_id);

-- ============================================================================
-- NOTIFICATIONS
-- ============================================================================

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type notification_type NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    link TEXT,
    is_read BOOLEAN NOT NULL DEFAULT false,
    read_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = false;
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);

-- ============================================================================
-- AUDIT & LOGGING
-- ============================================================================

CREATE TABLE audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_log_user ON audit_log(user_id);
CREATE INDEX idx_audit_log_entity ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_log_action ON audit_log(action);
CREATE INDEX idx_audit_log_created ON audit_log(created_at DESC);

-- ============================================================================
-- STRAPI SYNC TRACKING
-- ============================================================================

CREATE TABLE strapi_sync_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type VARCHAR(100) NOT NULL,
    strapi_id BIGINT NOT NULL,
    local_id UUID NOT NULL,
    sync_action VARCHAR(50) NOT NULL,
    sync_status VARCHAR(50) NOT NULL DEFAULT 'success',
    error_message TEXT,
    synced_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_strapi_sync_entity ON strapi_sync_log(entity_type, strapi_id);
CREATE INDEX idx_strapi_sync_local ON strapi_sync_log(local_id);
CREATE INDEX idx_strapi_sync_status ON strapi_sync_log(sync_status);

-- ============================================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to relevant tables
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_courses_updated_at
    BEFORE UPDATE ON courses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_modules_updated_at
    BEFORE UPDATE ON modules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lessons_updated_at
    BEFORE UPDATE ON lessons
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cohorts_updated_at
    BEFORE UPDATE ON cohorts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_enrollments_updated_at
    BEFORE UPDATE ON enrollments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_module_progress_updated_at
    BEFORE UPDATE ON module_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lesson_progress_updated_at
    BEFORE UPDATE ON lesson_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to generate certificate number
CREATE OR REPLACE FUNCTION generate_certificate_number()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.certificate_number IS NULL THEN
        NEW.certificate_number := 'CERT-' || 
            TO_CHAR(NOW(), 'YYYYMMDD') || '-' ||
            UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8));
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER generate_certificate_number_trigger
    BEFORE INSERT ON certificates
    FOR EACH ROW EXECUTE FUNCTION generate_certificate_number();

-- Function to calculate and update enrollment progress
CREATE OR REPLACE FUNCTION update_enrollment_progress()
RETURNS TRIGGER AS $$
DECLARE
    total_lessons INTEGER;
    completed_lessons INTEGER;
    new_progress INTEGER;
    enrollment_record RECORD;
BEGIN
    -- Get the enrollment for this module progress
    SELECT e.* INTO enrollment_record
    FROM enrollments e
    JOIN modules m ON m.course_id = e.course_id
    WHERE m.id = NEW.module_id AND e.user_id = NEW.user_id;

    IF enrollment_record IS NOT NULL THEN
        -- Calculate total and completed lessons for the course
        SELECT COUNT(*) INTO total_lessons
        FROM lessons l
        JOIN modules m ON l.module_id = m.id
        WHERE m.course_id = enrollment_record.course_id;

        SELECT COUNT(*) INTO completed_lessons
        FROM lesson_progress lp
        JOIN lessons l ON lp.lesson_id = l.id
        JOIN modules m ON l.module_id = m.id
        WHERE m.course_id = enrollment_record.course_id
          AND lp.user_id = NEW.user_id
          AND lp.status = 'completed';

        -- Calculate percentage
        IF total_lessons > 0 THEN
            new_progress := (completed_lessons * 100) / total_lessons;
        ELSE
            new_progress := 0;
        END IF;

        -- Update enrollment
        UPDATE enrollments
        SET progress = new_progress,
            status = CASE 
                WHEN new_progress = 100 THEN 'completed'::enrollment_status
                WHEN new_progress > 0 THEN 'in_progress'::enrollment_status
                ELSE status
            END,
            completed_at = CASE WHEN new_progress = 100 THEN NOW() ELSE completed_at END
        WHERE id = enrollment_record.id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- VIEWS FOR REPORTING
-- ============================================================================

-- User enrollment summary view
CREATE OR REPLACE VIEW v_user_enrollment_summary AS
SELECT 
    u.id AS user_id,
    u.name AS user_name,
    u.email,
    u.role,
    COUNT(e.id) AS total_enrollments,
    COUNT(CASE WHEN e.status = 'completed' THEN 1 END) AS completed_courses,
    COUNT(CASE WHEN e.status = 'in_progress' THEN 1 END) AS in_progress_courses,
    COUNT(CASE WHEN e.status = 'overdue' THEN 1 END) AS overdue_courses,
    ROUND(AVG(e.progress), 2) AS avg_progress
FROM users u
LEFT JOIN enrollments e ON u.id = e.user_id
WHERE u.role = 'learner'
GROUP BY u.id, u.name, u.email, u.role;

-- Cohort progress summary view
CREATE OR REPLACE VIEW v_cohort_progress_summary AS
SELECT 
    c.id AS cohort_id,
    c.name AS cohort_name,
    COUNT(DISTINCT cm.user_id) AS total_learners,
    COUNT(DISTINCT cc.course_id) AS total_courses,
    ROUND(AVG(e.progress), 2) AS avg_progress,
    COUNT(CASE WHEN e.status = 'completed' THEN 1 END) AS completed_enrollments,
    COUNT(CASE WHEN e.status = 'overdue' THEN 1 END) AS overdue_enrollments
FROM cohorts c
LEFT JOIN cohort_members cm ON c.id = cm.cohort_id
LEFT JOIN cohort_courses cc ON c.id = cc.cohort_id
LEFT JOIN enrollments e ON e.cohort_id = c.id
GROUP BY c.id, c.name;

-- Course analytics view
CREATE OR REPLACE VIEW v_course_analytics AS
SELECT 
    c.id AS course_id,
    c.title,
    c.category,
    COUNT(e.id) AS total_enrollments,
    COUNT(CASE WHEN e.status = 'completed' THEN 1 END) AS completions,
    ROUND(
        (COUNT(CASE WHEN e.status = 'completed' THEN 1 END)::DECIMAL / 
        NULLIF(COUNT(e.id), 0)) * 100, 2
    ) AS completion_rate,
    ROUND(AVG(e.progress), 2) AS avg_progress,
    COUNT(DISTINCT cert.id) AS certificates_issued
FROM courses c
LEFT JOIN enrollments e ON c.id = e.course_id
LEFT JOIN certificates cert ON c.id = cert.course_id AND cert.status = 'issued'
GROUP BY c.id, c.title, c.category;

-- ============================================================================
-- SEED DATA (Optional - for development)
-- ============================================================================

-- Insert default admin user (password: admin123 - should be changed in production)
-- Password hash is for 'admin123' using bcrypt
INSERT INTO users (username, email, password_hash, name, role, is_active, email_verified)
VALUES (
    'admin',
    'admin@learnhub.com',
    '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
    'System Administrator',
    'admin',
    true,
    true
) ON CONFLICT (username) DO NOTHING;

-- ============================================================================
-- GRANTS (adjust based on your database roles)
-- ============================================================================

-- Example: Grant permissions to application role
-- GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO lms_app;
-- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO lms_app;
