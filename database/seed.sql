-- ============================================================================
-- LearnHub LMS - Seed Data for Development/Testing
-- ============================================================================
-- Run this after schema.sql to populate initial data
-- ============================================================================
--
-- !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
-- !! WARNING: FOR DEVELOPMENT/TESTING ONLY                                !!
-- !! All password hashes below use the demo password 'demo123'.           !!
-- !! DO NOT deploy this data to production. Change all passwords and      !!
-- !! remove demo accounts before any production or staging deployment.    !!
-- !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
--

-- ============================================================================
-- USERS
-- ============================================================================
-- Note: Password hash is for 'demo123' using bcrypt

-- Admin user
INSERT INTO users (id, username, email, password_hash, name, role, department, job_title, is_active, email_verified)
VALUES 
    ('a0000000-0000-0000-0000-000000000001', 'demo_admin', 'admin@example.com', 
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R', 
     'Alex Admin', 'admin', 'IT', 'System Administrator', true, true)
ON CONFLICT (username) DO NOTHING;

-- Instructor users
INSERT INTO users (id, username, email, password_hash, name, role, department, job_title, is_active, email_verified)
VALUES 
    ('i0000000-0000-0000-0000-000000000001', 'demo_instructor', 'instructor@example.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Irene Instructor', 'instructor', 'Training', 'Senior Trainer', true, true),
    ('i0000000-0000-0000-0000-000000000002', 'john_trainer', 'john.trainer@example.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'John Trainer', 'instructor', 'Training', 'Technical Trainer', true, true)
ON CONFLICT (username) DO NOTHING;

-- Learner users
INSERT INTO users (id, username, email, password_hash, name, role, department, job_title, is_active, email_verified)
VALUES 
    ('l0000000-0000-0000-0000-000000000001', 'demo_learner', 'learner@example.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Larry Learner', 'learner', 'Engineering', 'Software Developer', true, true),
    ('l0000000-0000-0000-0000-000000000002', 'sarah_student', 'sarah.student@example.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Sarah Student', 'learner', 'Marketing', 'Marketing Associate', true, true),
    ('l0000000-0000-0000-0000-000000000003', 'mike_miller', 'mike.miller@example.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Mike Miller', 'learner', 'Sales', 'Sales Representative', true, true),
    ('l0000000-0000-0000-0000-000000000004', 'emma_wilson', 'emma.wilson@example.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Emma Wilson', 'learner', 'HR', 'HR Specialist', true, true),
    ('l0000000-0000-0000-0000-000000000005', 'david_chen', 'david.chen@example.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'David Chen', 'learner', 'Engineering', 'Senior Engineer', true, true)
ON CONFLICT (username) DO NOTHING;

-- ============================================================================
-- COURSES (Strapi IDs are placeholders - replace with actual Strapi content IDs)
-- ============================================================================

INSERT INTO courses (id, strapi_id, title, description, category, duration_minutes, difficulty_level, enrollment_mode, is_published, is_featured)
VALUES 
    ('c0000000-0000-0000-0000-000000000001', 1001, 'Introduction to TypeScript',
     'Learn the fundamentals of TypeScript including types, interfaces, and generics.',
     'Development', 180, 'Beginner', 'self_paced', true, true),
    ('c0000000-0000-0000-0000-000000000002', 1002, 'React for Beginners',
     'Build modern web applications with React, including hooks and state management.',
     'Development', 240, 'Beginner', 'self_paced', true, true),
    ('c0000000-0000-0000-0000-000000000003', 1003, 'Advanced Node.js',
     'Master advanced Node.js concepts including streams, clusters, and performance optimization.',
     'Development', 300, 'Advanced', 'instructor_led', true, false),
    ('c0000000-0000-0000-0000-000000000004', 1004, 'Leadership Fundamentals',
     'Develop essential leadership skills for managing teams effectively.',
     'Soft Skills', 120, 'Intermediate', 'cohort_based', true, true),
    ('c0000000-0000-0000-0000-000000000005', 1005, 'Data Analysis with Python',
     'Learn to analyze data using Python, pandas, and visualization libraries.',
     'Data Science', 360, 'Intermediate', 'self_paced', true, false),
    ('c0000000-0000-0000-0000-000000000006', 1006, 'Cybersecurity Essentials',
     'Understand cybersecurity fundamentals and best practices for protecting systems.',
     'Security', 200, 'Beginner', 'self_paced', true, false)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- MODULES (Strapi IDs are placeholders)
-- ============================================================================

-- TypeScript course modules
INSERT INTO modules (id, strapi_id, course_id, title, description, order_index, duration_minutes)
VALUES 
    ('m0000000-0000-0000-0000-000000000001', 2001, 'c0000000-0000-0000-0000-000000000001',
     'Getting Started with TypeScript', 'Introduction and setup', 1, 30),
    ('m0000000-0000-0000-0000-000000000002', 2002, 'c0000000-0000-0000-0000-000000000001',
     'Basic Types', 'Understanding TypeScript types', 2, 45),
    ('m0000000-0000-0000-0000-000000000003', 2003, 'c0000000-0000-0000-0000-000000000001',
     'Interfaces and Classes', 'Object-oriented TypeScript', 3, 60),
    ('m0000000-0000-0000-0000-000000000004', 2004, 'c0000000-0000-0000-0000-000000000001',
     'Generics', 'Working with generic types', 4, 45)
ON CONFLICT DO NOTHING;

-- React course modules
INSERT INTO modules (id, strapi_id, course_id, title, description, order_index, duration_minutes)
VALUES 
    ('m0000000-0000-0000-0000-000000000011', 2011, 'c0000000-0000-0000-0000-000000000002',
     'React Fundamentals', 'Components, JSX, and Props', 1, 60),
    ('m0000000-0000-0000-0000-000000000012', 2012, 'c0000000-0000-0000-0000-000000000002',
     'State and Hooks', 'Managing state with hooks', 2, 60),
    ('m0000000-0000-0000-0000-000000000013', 2013, 'c0000000-0000-0000-0000-000000000002',
     'Routing and Navigation', 'Client-side routing', 3, 45),
    ('m0000000-0000-0000-0000-000000000014', 2014, 'c0000000-0000-0000-0000-000000000002',
     'API Integration', 'Fetching data and forms', 4, 75)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- LESSONS (Strapi IDs are placeholders)
-- ============================================================================

-- TypeScript Module 1 lessons
INSERT INTO lessons (id, strapi_id, module_id, title, content_type, order_index, duration_minutes, is_mandatory)
VALUES 
    ('ls000000-0000-0000-0000-000000000001', 3001, 'm0000000-0000-0000-0000-000000000001',
     'What is TypeScript?', 'video', 1, 10, true),
    ('ls000000-0000-0000-0000-000000000002', 3002, 'm0000000-0000-0000-0000-000000000001',
     'Installing TypeScript', 'video', 2, 8, true),
    ('ls000000-0000-0000-0000-000000000003', 3003, 'm0000000-0000-0000-0000-000000000001',
     'Your First TypeScript File', 'interactive', 3, 12, true)
ON CONFLICT DO NOTHING;

-- TypeScript Module 2 lessons
INSERT INTO lessons (id, strapi_id, module_id, title, content_type, order_index, duration_minutes, is_mandatory)
VALUES 
    ('ls000000-0000-0000-0000-000000000004', 3004, 'm0000000-0000-0000-0000-000000000002',
     'Primitive Types', 'video', 1, 15, true),
    ('ls000000-0000-0000-0000-000000000005', 3005, 'm0000000-0000-0000-0000-000000000002',
     'Arrays and Tuples', 'video', 2, 12, true),
    ('ls000000-0000-0000-0000-000000000006', 3006, 'm0000000-0000-0000-0000-000000000002',
     'Type Inference', 'article', 3, 10, true),
    ('ls000000-0000-0000-0000-000000000007', 3007, 'm0000000-0000-0000-0000-000000000002',
     'Quiz: Basic Types', 'quiz', 4, 8, true)
ON CONFLICT DO NOTHING;

-- React Module 1 lessons
INSERT INTO lessons (id, strapi_id, module_id, title, content_type, order_index, duration_minutes, is_mandatory)
VALUES 
    ('ls000000-0000-0000-0000-000000000011', 3011, 'm0000000-0000-0000-0000-000000000011',
     'Introduction to React', 'video', 1, 15, true),
    ('ls000000-0000-0000-0000-000000000012', 3012, 'm0000000-0000-0000-0000-000000000011',
     'Creating Components', 'video', 2, 20, true),
    ('ls000000-0000-0000-0000-000000000013', 3013, 'm0000000-0000-0000-0000-000000000011',
     'Props and Data Flow', 'interactive', 3, 25, true)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- COHORTS
-- ============================================================================

INSERT INTO cohorts (id, name, description, start_date, end_date, max_capacity, is_active)
VALUES 
    ('ch000000-0000-0000-0000-000000000001', 'Q1 2024 Engineering Cohort',
     'New hires onboarding for engineering department', '2024-01-15', '2024-03-15', 25, true),
    ('ch000000-0000-0000-0000-000000000002', 'Leadership Development Program',
     'Leadership training for senior staff', '2024-02-01', '2024-05-01', 15, true),
    ('ch000000-0000-0000-0000-000000000003', 'Sales Team Training',
     'Product knowledge and sales techniques', '2024-01-01', '2024-02-28', 30, true)
ON CONFLICT DO NOTHING;

-- Cohort members
INSERT INTO cohort_members (cohort_id, user_id)
VALUES 
    ('ch000000-0000-0000-0000-000000000001', 'l0000000-0000-0000-0000-000000000001'),
    ('ch000000-0000-0000-0000-000000000001', 'l0000000-0000-0000-0000-000000000005'),
    ('ch000000-0000-0000-0000-000000000002', 'l0000000-0000-0000-0000-000000000004'),
    ('ch000000-0000-0000-0000-000000000003', 'l0000000-0000-0000-0000-000000000003')
ON CONFLICT DO NOTHING;

-- Cohort instructors
INSERT INTO cohort_instructors (cohort_id, instructor_id, is_primary)
VALUES 
    ('ch000000-0000-0000-0000-000000000001', 'i0000000-0000-0000-0000-000000000001', true),
    ('ch000000-0000-0000-0000-000000000001', 'i0000000-0000-0000-0000-000000000002', false),
    ('ch000000-0000-0000-0000-000000000002', 'i0000000-0000-0000-0000-000000000001', true),
    ('ch000000-0000-0000-0000-000000000003', 'i0000000-0000-0000-0000-000000000002', true)
ON CONFLICT DO NOTHING;

-- Cohort courses
INSERT INTO cohort_courses (cohort_id, course_id, due_date, is_mandatory)
VALUES 
    ('ch000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', '2024-02-15', true),
    ('ch000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000002', '2024-03-15', true),
    ('ch000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000004', '2024-04-01', true),
    ('ch000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000006', '2024-02-15', false)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- ENROLLMENTS
-- ============================================================================

INSERT INTO enrollments (id, user_id, course_id, cohort_id, status, progress, enrolled_at, started_at, due_date)
VALUES 
    -- Larry Learner enrollments
    ('e0000000-0000-0000-0000-000000000001', 'l0000000-0000-0000-0000-000000000001', 
     'c0000000-0000-0000-0000-000000000001', 'ch000000-0000-0000-0000-000000000001',
     'in_progress', 65, NOW() - INTERVAL '30 days', NOW() - INTERVAL '28 days', NOW() + INTERVAL '15 days'),
    ('e0000000-0000-0000-0000-000000000002', 'l0000000-0000-0000-0000-000000000001', 
     'c0000000-0000-0000-0000-000000000002', 'ch000000-0000-0000-0000-000000000001',
     'not_started', 0, NOW() - INTERVAL '10 days', NULL, NOW() + INTERVAL '45 days'),
    
    -- Sarah Student enrollments  
    ('e0000000-0000-0000-0000-000000000003', 'l0000000-0000-0000-0000-000000000002', 
     'c0000000-0000-0000-0000-000000000001', NULL,
     'completed', 100, NOW() - INTERVAL '60 days', NOW() - INTERVAL '58 days', NULL),
    ('e0000000-0000-0000-0000-000000000004', 'l0000000-0000-0000-0000-000000000002', 
     'c0000000-0000-0000-0000-000000000005', NULL,
     'in_progress', 40, NOW() - INTERVAL '20 days', NOW() - INTERVAL '18 days', NOW() + INTERVAL '30 days'),
     
    -- Mike Miller enrollments
    ('e0000000-0000-0000-0000-000000000005', 'l0000000-0000-0000-0000-000000000003', 
     'c0000000-0000-0000-0000-000000000006', 'ch000000-0000-0000-0000-000000000003',
     'in_progress', 25, NOW() - INTERVAL '15 days', NOW() - INTERVAL '12 days', NOW() + INTERVAL '20 days'),
     
    -- Emma Wilson enrollments
    ('e0000000-0000-0000-0000-000000000006', 'l0000000-0000-0000-0000-000000000004', 
     'c0000000-0000-0000-0000-000000000004', 'ch000000-0000-0000-0000-000000000002',
     'in_progress', 50, NOW() - INTERVAL '25 days', NOW() - INTERVAL '22 days', NOW() + INTERVAL '60 days'),
     
    -- David Chen enrollments
    ('e0000000-0000-0000-0000-000000000007', 'l0000000-0000-0000-0000-000000000005', 
     'c0000000-0000-0000-0000-000000000001', 'ch000000-0000-0000-0000-000000000001',
     'completed', 100, NOW() - INTERVAL '45 days', NOW() - INTERVAL '43 days', NULL),
    ('e0000000-0000-0000-0000-000000000008', 'l0000000-0000-0000-0000-000000000005', 
     'c0000000-0000-0000-0000-000000000003', NULL,
     'overdue', 75, NOW() - INTERVAL '40 days', NOW() - INTERVAL '38 days', NOW() - INTERVAL '5 days')
ON CONFLICT DO NOTHING;

-- Update completed enrollments with completion date
UPDATE enrollments SET completed_at = NOW() - INTERVAL '10 days' WHERE status = 'completed';

-- ============================================================================
-- CERTIFICATES
-- ============================================================================

INSERT INTO certificates (id, user_id, course_id, enrollment_id, status, issued_at)
VALUES 
    ('cert0000-0000-0000-0000-000000000001', 'l0000000-0000-0000-0000-000000000002', 
     'c0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000003',
     'issued', NOW() - INTERVAL '10 days'),
    ('cert0000-0000-0000-0000-000000000002', 'l0000000-0000-0000-0000-000000000005', 
     'c0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000007',
     'issued', NOW() - INTERVAL '5 days')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- ACHIEVEMENTS
-- ============================================================================

INSERT INTO achievements (id, name, description, points, is_active)
VALUES 
    ('ach00000-0000-0000-0000-000000000001', 'First Steps', 
     'Complete your first lesson', 10, true),
    ('ach00000-0000-0000-0000-000000000002', 'Course Completer', 
     'Complete your first course', 50, true),
    ('ach00000-0000-0000-0000-000000000003', 'Fast Learner', 
     'Complete a course before the due date', 25, true),
    ('ach00000-0000-0000-0000-000000000004', 'Knowledge Seeker', 
     'Enroll in 5 courses', 30, true),
    ('ach00000-0000-0000-0000-000000000005', 'Perfect Score', 
     'Score 100% on a quiz', 20, true)
ON CONFLICT DO NOTHING;

-- User achievements
INSERT INTO user_achievements (user_id, achievement_id)
VALUES 
    ('l0000000-0000-0000-0000-000000000002', 'ach00000-0000-0000-0000-000000000001'),
    ('l0000000-0000-0000-0000-000000000002', 'ach00000-0000-0000-0000-000000000002'),
    ('l0000000-0000-0000-0000-000000000005', 'ach00000-0000-0000-0000-000000000001'),
    ('l0000000-0000-0000-0000-000000000005', 'ach00000-0000-0000-0000-000000000002'),
    ('l0000000-0000-0000-0000-000000000005', 'ach00000-0000-0000-0000-000000000003')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- NOTIFICATIONS (sample)
-- ============================================================================

INSERT INTO notifications (user_id, type, title, message, is_read)
VALUES 
    ('l0000000-0000-0000-0000-000000000001', 'enrollment', 'New Course Assignment',
     'You have been enrolled in "Introduction to TypeScript"', false),
    ('l0000000-0000-0000-0000-000000000001', 'deadline', 'Upcoming Deadline',
     'Your TypeScript course is due in 15 days', false),
    ('l0000000-0000-0000-0000-000000000002', 'achievement', 'Achievement Unlocked!',
     'Congratulations! You earned the "Course Completer" badge', true),
    ('l0000000-0000-0000-0000-000000000005', 'completion', 'Course Completed',
     'You have successfully completed "Introduction to TypeScript"', true)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Verify data was inserted correctly
DO $$
DECLARE
    user_count INTEGER;
    course_count INTEGER;
    enrollment_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO user_count FROM users;
    SELECT COUNT(*) INTO course_count FROM courses;
    SELECT COUNT(*) INTO enrollment_count FROM enrollments;
    
    RAISE NOTICE 'Seed data verification:';
    RAISE NOTICE '  Users: %', user_count;
    RAISE NOTICE '  Courses: %', course_count;
    RAISE NOTICE '  Enrollments: %', enrollment_count;
END $$;
