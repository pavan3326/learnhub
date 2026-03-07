-- Performance indexes for concurrent learner scalability (1000+ users)
-- These indexes cover the most frequently queried foreign key and filter columns.
-- Safe to run multiple times (IF NOT EXISTS).
-- Assumes search_path includes the learnhub schema.

SET search_path TO learnhub, public;

-- Enrollments: queried on nearly every learner request
CREATE INDEX IF NOT EXISTS idx_enrollments_user_id ON enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id ON enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_cohort_id ON enrollments(cohort_id);

-- Lesson progress: N+1 hotspot in course progress calculation
CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_lesson ON lesson_progress(user_id, lesson_id);

-- Module progress
CREATE INDEX IF NOT EXISTS idx_module_progress_user_module ON module_progress(user_id, module_id);

-- Cohort members: iterated in instructor routes
CREATE INDEX IF NOT EXISTS idx_cohort_members_cohort ON cohort_members(cohort_id);
CREATE INDEX IF NOT EXISTS idx_cohort_members_user ON cohort_members(user_id);

-- CMS unit progress: learner unit tracking
CREATE INDEX IF NOT EXISTS idx_cms_unit_progress_user_unit ON cms_unit_progress(user_id, unit_id);

-- CMS product enrollments: learner dashboard / my-learning
CREATE INDEX IF NOT EXISTS idx_cms_product_enrollments_user ON cms_product_enrollments(user_id);

-- Activity events: admin activity log page with date filters
CREATE INDEX IF NOT EXISTS idx_activity_events_user_created ON activity_events(user_id, created_at DESC);

-- Audit logs: admin audit log page
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_created ON audit_logs(actor_id, created_at DESC);

-- Notifications: user notification bell
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

-- CMS join tables: product structure queries
CREATE INDEX IF NOT EXISTS idx_cms_product_modules_product ON cms_product_modules(product_id);
CREATE INDEX IF NOT EXISTS idx_cms_module_units_module ON cms_module_units(module_id);

-- Assessment attempts: queried per user per assessment
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user ON assessment_attempts(user_id);

-- CMS path progress
CREATE INDEX IF NOT EXISTS idx_cms_path_progress_user ON cms_path_progress(user_id);

-- Session table: connect-pg-simple prune queries
CREATE INDEX IF NOT EXISTS idx_session_expire ON session(expire);
