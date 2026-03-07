-- Performance indexes for concurrent learner scalability (1000+ users)
-- These indexes cover the most frequently queried foreign key and filter columns.
-- Safe to run multiple times (IF NOT EXISTS).

-- Enrollments: queried on nearly every learner request
CREATE INDEX IF NOT EXISTS idx_enrollments_user_id ON learnhub.enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id ON learnhub.enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_cohort_id ON learnhub.enrollments(cohort_id);

-- Lesson progress: N+1 hotspot in course progress calculation
CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_lesson ON learnhub.lesson_progress(user_id, lesson_id);

-- Module progress
CREATE INDEX IF NOT EXISTS idx_module_progress_user_module ON learnhub.module_progress(user_id, module_id);

-- Cohort members: iterated in instructor routes
CREATE INDEX IF NOT EXISTS idx_cohort_members_cohort ON learnhub.cohort_members(cohort_id);
CREATE INDEX IF NOT EXISTS idx_cohort_members_user ON learnhub.cohort_members(user_id);

-- CMS unit progress: learner unit tracking
CREATE INDEX IF NOT EXISTS idx_cms_unit_progress_user_unit ON learnhub.cms_unit_progress(user_id, unit_id);

-- CMS product enrollments: learner dashboard / my-learning
CREATE INDEX IF NOT EXISTS idx_cms_product_enrollments_user ON learnhub.cms_product_enrollments(user_id);

-- Activity events: admin activity log page with date filters
CREATE INDEX IF NOT EXISTS idx_activity_events_user_created ON learnhub.activity_events(user_id, created_at DESC);

-- Audit logs: admin audit log page
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_created ON learnhub.audit_logs(actor_id, created_at DESC);

-- Notifications: user notification bell
CREATE INDEX IF NOT EXISTS idx_notifications_user ON learnhub.notifications(user_id);

-- CMS join tables: product structure queries
CREATE INDEX IF NOT EXISTS idx_cms_product_modules_product ON learnhub.cms_product_modules(product_id);
CREATE INDEX IF NOT EXISTS idx_cms_module_units_module ON learnhub.cms_module_units(module_id);

-- Assessment attempts: queried per user per assessment
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user ON learnhub.assessment_attempts(user_id);

-- CMS path progress
CREATE INDEX IF NOT EXISTS idx_cms_path_progress_user ON learnhub.cms_path_progress(user_id);

-- Session table: connect-pg-simple prune queries
CREATE INDEX IF NOT EXISTS idx_session_expire ON learnhub.session(expire);
