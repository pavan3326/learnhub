-- ============================================================================
-- LearnHub LMS - Master Seed Data
-- ============================================================================
-- Run this AFTER schema.sql and schema_additions.sql
-- Provides comprehensive test data for all LMS functionality
-- ============================================================================

SET search_path TO learnhub;

-- Optional: reset data to allow safe re-runs
-- Uncomment the following TRUNCATE if you want a clean reseed each time.
-- TRUNCATE TABLE
--     users, user_sessions, courses, modules, lessons, course_prerequisites,
--     cohorts, cohort_members, cohort_instructors, cohort_courses, enrollments,
--     module_progress, lesson_progress, certificates, achievements, user_achievements,
--     notifications, audit_log, strapi_sync_log
-- RESTART IDENTITY CASCADE;

-- Clear existing data (optional - uncomment if needed)
-- TRUNCATE users, courses, modules, lessons, cohorts, enrollments CASCADE;

-- ============================================================================
-- USERS
-- ============================================================================
-- Password hash is bcrypt for 'demo123'
--
-- !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
-- !! WARNING: FOR DEVELOPMENT/TESTING ONLY                                !!
-- !! All password hashes below use the demo password 'demo123'.           !!
-- !! DO NOT deploy this data to production. Change all passwords and      !!
-- !! remove demo accounts before any production or staging deployment.    !!
-- !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
--

-- Admin Users
INSERT INTO users (id, username, email, password_hash, name, role, department, job_title, avatar_url, is_active, email_verified, created_at)
VALUES 
    ('a0000001-0000-0000-0000-000000000001', 'demo_admin', 'admin@learnhub.com', 
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R', 
     'Alex Administrator', 'admin', 'IT', 'System Administrator', NULL, true, true, NOW() - INTERVAL '180 days'),
    ('a0000001-0000-0000-0000-000000000002', 'sarah_admin', 'sarah.admin@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Sarah Chen', 'admin', 'HR', 'HR Director', NULL, true, true, NOW() - INTERVAL '150 days')
ON CONFLICT DO NOTHING;

-- Instructor Users
INSERT INTO users (id, username, email, password_hash, name, role, department, job_title, avatar_url, is_active, email_verified, created_at)
VALUES 
    ('096d6dba-8c2d-516e-9c17-3ec0d7a55dc0', 'demo_instructor', 'instructor@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Dr. James Wilson', 'instructor', 'Training', 'Senior Technical Trainer', NULL, true, true, NOW() - INTERVAL '120 days'),
    ('ff6cfeae-62c9-58b2-ad61-9009e94b4b7f', 'maria_trainer', 'maria.trainer@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Maria Garcia', 'instructor', 'Training', 'Leadership Coach', NULL, true, true, NOW() - INTERVAL '100 days'),
    ('cd4013e3-dbb5-565f-ae04-191bb0fce7d8', 'robert_tech', 'robert.tech@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Robert Kim', 'instructor', 'Engineering', 'Principal Engineer', NULL, true, true, NOW() - INTERVAL '90 days'),
    ('0c75a848-a15b-592d-852d-9b5fe54295be', 'lisa_security', 'lisa.security@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Lisa Thompson', 'instructor', 'Security', 'Security Specialist', NULL, true, true, NOW() - INTERVAL '85 days')
ON CONFLICT DO NOTHING;

-- Learner Users
INSERT INTO users (id, username, email, password_hash, name, role, department, job_title, avatar_url, is_active, email_verified, created_at)
VALUES 
    ('5dabd042-9f70-593f-ba47-d8ed05d6acff', 'demo_learner', 'learner@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Larry Patterson', 'learner', 'Engineering', 'Software Developer', NULL, true, true, NOW() - INTERVAL '60 days'),
    ('3fdb0ad0-2272-5334-a3be-e8b78f98d273', 'emma_wilson', 'emma.wilson@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Emma Wilson', 'learner', 'Marketing', 'Marketing Manager', NULL, true, true, NOW() - INTERVAL '55 days'),
    ('beb6ff27-d172-5c06-814c-522800cbe594', 'michael_brown', 'michael.brown@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Michael Brown', 'learner', 'Sales', 'Sales Representative', NULL, true, true, NOW() - INTERVAL '50 days'),
    ('52a97a28-49c8-522a-b409-0bf70eae25a8', 'jessica_davis', 'jessica.davis@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Jessica Davis', 'learner', 'HR', 'HR Specialist', NULL, true, true, NOW() - INTERVAL '45 days'),
    ('4418d54e-2c5b-5fe9-814d-98d3ab922571', 'david_chen', 'david.chen@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'David Chen', 'learner', 'Engineering', 'Senior Engineer', NULL, true, true, NOW() - INTERVAL '40 days'),
    ('2c8a2c3f-0d6f-5021-8087-7a705e61f538', 'amanda_taylor', 'amanda.taylor@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Amanda Taylor', 'learner', 'Finance', 'Financial Analyst', NULL, true, true, NOW() - INTERVAL '35 days'),
    ('526be842-0932-527f-89f4-5f11513d64ec', 'chris_johnson', 'chris.johnson@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Chris Johnson', 'learner', 'Operations', 'Operations Manager', NULL, true, true, NOW() - INTERVAL '30 days'),
    ('c03d50b3-fdc5-52a9-bdba-95d28c5a2c85', 'nicole_martinez', 'nicole.martinez@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Nicole Martinez', 'learner', 'Customer Success', 'Customer Success Manager', NULL, true, true, NOW() - INTERVAL '25 days'),
    ('a729cfdf-de9c-5f6b-bdd1-7c556457ec2a', 'ryan_anderson', 'ryan.anderson@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Ryan Anderson', 'learner', 'Engineering', 'DevOps Engineer', NULL, true, true, NOW() - INTERVAL '20 days'),
    ('7da0ec10-15b3-5b49-b7c7-7f702dfa265a', 'stephanie_lee', 'stephanie.lee@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Stephanie Lee', 'learner', 'Design', 'UX Designer', NULL, true, true, NOW() - INTERVAL '15 days'),
    ('367d5947-1243-52bf-af01-a8aa13afaf07', 'kevin_white', 'kevin.white@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Kevin White', 'learner', 'Legal', 'Legal Counsel', NULL, true, true, NOW() - INTERVAL '10 days'),
    ('38c33dd8-cec0-54d1-8b89-6f06eb4bc59b', 'jennifer_harris', 'jennifer.harris@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Jennifer Harris', 'learner', 'Product', 'Product Manager', NULL, true, true, NOW() - INTERVAL '5 days'),
    -- Inactive user for testing
    ('f803e669-0419-5310-96de-2097b1b3935a', 'inactive_user', 'inactive@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Inactive User', 'learner', 'Former', 'Former Employee', NULL, false, true, NOW() - INTERVAL '200 days')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- COURSES (Strapi IDs are placeholders)
-- ============================================================================

INSERT INTO courses (id, strapi_id, title, description, category, thumbnail_url, duration_minutes, difficulty_level, enrollment_mode, is_published, is_featured, instructor_id, tags, learning_objectives, target_audience, estimated_completion_hours, created_at)
VALUES 
    -- Development Courses
    ('c0000001-0000-0000-0000-000000000001', 1001, 
     'Introduction to TypeScript',
     'Master the fundamentals of TypeScript including types, interfaces, generics, and advanced patterns. This comprehensive course takes you from JavaScript basics to production-ready TypeScript code.',
     'Development', NULL, 180, 'Beginner', 'self_paced', true, true,
     '096d6dba-8c2d-516e-9c17-3ec0d7a55dc0',
     ARRAY['typescript', 'javascript', 'programming', 'web development'],
     ARRAY['Understand TypeScript type system', 'Create interfaces and type aliases', 'Use generics effectively', 'Configure TypeScript projects'],
     'JavaScript developers looking to adopt TypeScript', 3.0,
     NOW() - INTERVAL '90 days'),

    ('c0000001-0000-0000-0000-000000000002', 1002,
     'React Fundamentals',
     'Build modern web applications with React. Learn components, hooks, state management, and best practices for creating scalable React applications.',
     'Development', NULL, 240, 'Beginner', 'self_paced', true, true,
     '096d6dba-8c2d-516e-9c17-3ec0d7a55dc0',
     ARRAY['react', 'javascript', 'frontend', 'web development'],
     ARRAY['Build React components', 'Manage state with hooks', 'Handle side effects', 'Implement routing'],
     'Frontend developers new to React', 4.0,
     NOW() - INTERVAL '85 days'),

    ('c0000001-0000-0000-0000-000000000003', 1003,
     'Advanced Node.js',
     'Master advanced Node.js concepts including streams, clusters, performance optimization, and building scalable backend services.',
     'Development', NULL, 300, 'Advanced', 'instructor_led', true, false,
     'cd4013e3-dbb5-565f-ae04-191bb0fce7d8',
     ARRAY['nodejs', 'backend', 'javascript', 'api'],
     ARRAY['Implement streaming data', 'Build clustered applications', 'Optimize performance', 'Design scalable APIs'],
     'Experienced Node.js developers', 5.0,
     NOW() - INTERVAL '80 days'),

    ('c0000001-0000-0000-0000-000000000004', 1004,
     'Python for Data Science',
     'Learn Python programming with a focus on data analysis, visualization, and machine learning fundamentals using pandas, numpy, and scikit-learn.',
     'Data Science', NULL, 360, 'Intermediate', 'self_paced', true, true,
     'cd4013e3-dbb5-565f-ae04-191bb0fce7d8',
     ARRAY['python', 'data science', 'machine learning', 'analytics'],
     ARRAY['Analyze data with pandas', 'Create visualizations', 'Build ML models', 'Clean and prepare data'],
     'Analysts and developers interested in data science', 6.0,
     NOW() - INTERVAL '75 days'),

    -- Leadership & Soft Skills
    ('c0000001-0000-0000-0000-000000000005', 1005,
     'Leadership Fundamentals',
     'Develop essential leadership skills for managing teams, driving results, and creating a positive work environment. Includes practical exercises and case studies.',
     'Soft Skills', NULL, 180, 'Intermediate', 'cohort_based', true, true,
     'ff6cfeae-62c9-58b2-ad61-9009e94b4b7f',
     ARRAY['leadership', 'management', 'soft skills', 'team building'],
     ARRAY['Lead effective teams', 'Communicate with impact', 'Drive accountability', 'Develop others'],
     'New and aspiring managers', 3.0,
     NOW() - INTERVAL '70 days'),

    ('c0000001-0000-0000-0000-000000000006', 1006,
     'Effective Communication',
     'Master the art of professional communication including presentations, written communication, and difficult conversations.',
     'Soft Skills', NULL, 120, 'Beginner', 'self_paced', true, false,
     'ff6cfeae-62c9-58b2-ad61-9009e94b4b7f',
     ARRAY['communication', 'soft skills', 'presentations', 'writing'],
     ARRAY['Deliver impactful presentations', 'Write clear emails', 'Handle difficult conversations', 'Listen actively'],
     'All employees', 2.0,
     NOW() - INTERVAL '65 days'),

    -- Security & Compliance
    ('c0000001-0000-0000-0000-000000000007', 1007,
     'Cybersecurity Essentials',
     'Understand cybersecurity fundamentals, common threats, and best practices for protecting systems and data in the modern workplace.',
     'Security', NULL, 150, 'Beginner', 'self_paced', true, true,
     '0c75a848-a15b-592d-852d-9b5fe54295be',
     ARRAY['security', 'cybersecurity', 'compliance', 'data protection'],
     ARRAY['Identify security threats', 'Implement security best practices', 'Protect sensitive data', 'Respond to incidents'],
     'All employees handling sensitive data', 2.5,
     NOW() - INTERVAL '60 days'),

    ('c0000001-0000-0000-0000-000000000008', 1008,
     'Data Privacy & GDPR Compliance',
     'Learn about data privacy regulations including GDPR, CCPA, and organizational compliance requirements.',
     'Compliance', NULL, 90, 'Beginner', 'self_paced', true, false,
     '0c75a848-a15b-592d-852d-9b5fe54295be',
     ARRAY['gdpr', 'privacy', 'compliance', 'data protection'],
     ARRAY['Understand GDPR requirements', 'Handle personal data correctly', 'Respond to data requests', 'Maintain compliance'],
     'All employees', 1.5,
     NOW() - INTERVAL '55 days'),

    -- Business Skills
    ('c0000001-0000-0000-0000-000000000009', 1009,
     'Project Management Basics',
     'Learn fundamental project management concepts, methodologies (Agile, Waterfall), and tools for delivering successful projects.',
     'Business', NULL, 180, 'Beginner', 'self_paced', true, false,
     'ff6cfeae-62c9-58b2-ad61-9009e94b4b7f',
     ARRAY['project management', 'agile', 'scrum', 'business'],
     ARRAY['Plan projects effectively', 'Manage stakeholders', 'Track progress', 'Mitigate risks'],
     'Team leads and project coordinators', 3.0,
     NOW() - INTERVAL '50 days'),

    ('c0000001-0000-0000-0000-000000000010', 1010,
     'Business Analytics with Excel',
     'Master advanced Excel techniques for business analysis including pivot tables, formulas, charts, and data modeling.',
     'Business', NULL, 150, 'Intermediate', 'self_paced', true, false,
     'cd4013e3-dbb5-565f-ae04-191bb0fce7d8',
     ARRAY['excel', 'analytics', 'business intelligence', 'data analysis'],
     ARRAY['Create advanced formulas', 'Build pivot tables', 'Design dashboards', 'Analyze business data'],
     'Business analysts and finance professionals', 2.5,
     NOW() - INTERVAL '45 days'),

    -- Unpublished course for testing
    ('c0000001-0000-0000-0000-000000000011', 1011,
     'Advanced Machine Learning (Coming Soon)',
     'Deep dive into advanced machine learning algorithms, neural networks, and AI applications.',
     'Data Science', NULL, 480, 'Advanced', 'instructor_led', false, false,
     'cd4013e3-dbb5-565f-ae04-191bb0fce7d8',
     ARRAY['machine learning', 'ai', 'deep learning', 'neural networks'],
     ARRAY['Build neural networks', 'Implement deep learning', 'Deploy ML models', 'Optimize algorithms'],
     'Data scientists with ML experience', 8.0,
     NOW() - INTERVAL '30 days')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- COURSE PREREQUISITES
-- ============================================================================

INSERT INTO course_prerequisites (course_id, prerequisite_course_id, is_mandatory)
VALUES 
    ('c0000001-0000-0000-0000-000000000002', 'c0000001-0000-0000-0000-000000000001', false),  -- React recommends TypeScript
    ('c0000001-0000-0000-0000-000000000003', 'c0000001-0000-0000-0000-000000000001', true),   -- Advanced Node requires TypeScript
    ('c0000001-0000-0000-0000-000000000011', 'c0000001-0000-0000-0000-000000000004', true)    -- Advanced ML requires Python DS
ON CONFLICT DO NOTHING;

-- ============================================================================
-- MODULES
-- ============================================================================

-- TypeScript Course Modules
INSERT INTO modules (id, strapi_id, course_id, title, description, order_index, duration_minutes)
VALUES 
    ('114c2ed0-92c5-5c21-9c50-a1c482c34cf9', 2001, 'c0000001-0000-0000-0000-000000000001',
     'Getting Started', 'Introduction to TypeScript and environment setup', 1, 30),
    ('40c27cbe-ac86-5eb7-877f-266f2bdaff7f', 2002, 'c0000001-0000-0000-0000-000000000001',
     'Basic Types', 'Understanding primitive and built-in types', 2, 45),
    ('34f4177c-91e8-50c6-b67e-4bccb1d72704', 2003, 'c0000001-0000-0000-0000-000000000001',
     'Interfaces & Type Aliases', 'Defining custom types and contracts', 3, 50),
    ('6d800e70-c920-5acf-a2a3-dbb93edf0549', 2004, 'c0000001-0000-0000-0000-000000000001',
     'Generics', 'Creating reusable type-safe components', 4, 55)
ON CONFLICT DO NOTHING;

-- React Course Modules
INSERT INTO modules (id, strapi_id, course_id, title, description, order_index, duration_minutes)
VALUES 
    ('6c7ecc90-8c0f-56af-9803-fc50c8098dba', 2011, 'c0000001-0000-0000-0000-000000000002',
     'React Basics', 'Components, JSX, and the Virtual DOM', 1, 60),
    ('ee30f3f2-6890-5866-b151-afb514dcd1ae', 2012, 'c0000001-0000-0000-0000-000000000002',
     'State & Props', 'Managing data flow in React', 2, 55),
    ('725885dd-bbae-5f69-b8dc-8039f0e7d3c5', 2013, 'c0000001-0000-0000-0000-000000000002',
     'Hooks Deep Dive', 'useState, useEffect, and custom hooks', 3, 65),
    ('377a6ba9-3dfc-5d80-bafb-c84d181692ca', 2014, 'c0000001-0000-0000-0000-000000000002',
     'Routing & Navigation', 'Client-side routing with React Router', 4, 60)
ON CONFLICT DO NOTHING;

-- Leadership Course Modules
INSERT INTO modules (id, strapi_id, course_id, title, description, order_index, duration_minutes)
VALUES 
    ('2af1f190-880e-557e-93ca-93d796f400fd', 2021, 'c0000001-0000-0000-0000-000000000005',
     'Leadership Mindset', 'Developing a leadership identity', 1, 45),
    ('e7fbc0bf-4e60-54f2-97e6-8f0d320cc29d', 2022, 'c0000001-0000-0000-0000-000000000005',
     'Team Dynamics', 'Building and managing effective teams', 2, 50),
    ('e42120b7-0f55-51f0-9110-ff548009e818', 2023, 'c0000001-0000-0000-0000-000000000005',
     'Communication for Leaders', 'Communicating with impact and clarity', 3, 45),
    ('225e8ca1-32d9-58a0-9f65-4ac9b0e80547', 2024, 'c0000001-0000-0000-0000-000000000005',
     'Driving Performance', 'Goal setting, feedback, and accountability', 4, 40)
ON CONFLICT DO NOTHING;

-- Cybersecurity Course Modules
INSERT INTO modules (id, strapi_id, course_id, title, description, order_index, duration_minutes)
VALUES 
    ('f05215f9-3dba-56cf-9e45-9ad185ac1cbf', 2031, 'c0000001-0000-0000-0000-000000000007',
     'Security Fundamentals', 'Core concepts and terminology', 1, 35),
    ('9e5e09df-7664-5c08-bba4-cd12abf1413a', 2032, 'c0000001-0000-0000-0000-000000000007',
     'Common Threats', 'Phishing, malware, and social engineering', 2, 40),
    ('dc097f5a-ee2a-5fd9-8db5-541618d79fd1', 2033, 'c0000001-0000-0000-0000-000000000007',
     'Best Practices', 'Password management and secure behavior', 3, 40),
    ('47ae9b33-c26c-56fb-b79b-52e0fab042a9', 2034, 'c0000001-0000-0000-0000-000000000007',
     'Incident Response', 'What to do when security fails', 4, 35)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- LESSONS
-- ============================================================================

-- TypeScript Module 1 Lessons
INSERT INTO lessons (id, strapi_id, module_id, title, description, content_type, order_index, duration_minutes, is_mandatory, video_url, resources)
VALUES 
    ('e0d51cb4-ad35-5ce9-8d85-0dc5a6a96989', 3001, '114c2ed0-92c5-5c21-9c50-a1c482c34cf9',
     'What is TypeScript?', 'Overview of TypeScript and its benefits', 'video', 1, 8, true, NULL, '[]'),
    ('eeeb8b59-a1c7-50b0-b349-81ec2dcecef8', 3002, '114c2ed0-92c5-5c21-9c50-a1c482c34cf9',
     'Setting Up Your Environment', 'Installing Node.js and TypeScript', 'video', 2, 10, true, NULL, '[]'),
    ('20e6359a-4464-5100-94f1-8669cefaea7a', 3003, '114c2ed0-92c5-5c21-9c50-a1c482c34cf9',
     'Your First TypeScript File', 'Creating and compiling TypeScript', 'interactive', 3, 12, true, NULL, '[]')
ON CONFLICT DO NOTHING;

-- TypeScript Module 2 Lessons
INSERT INTO lessons (id, strapi_id, module_id, title, description, content_type, order_index, duration_minutes, is_mandatory, video_url, resources)
VALUES 
    ('b0bb9003-04ff-532c-af7f-3f411ce10744', 3004, '40c27cbe-ac86-5eb7-877f-266f2bdaff7f',
     'Primitive Types', 'String, number, boolean, and more', 'video', 1, 12, true, NULL, '[]'),
    ('907c613b-75cd-51ab-9606-c00cc7a1c624', 3005, '40c27cbe-ac86-5eb7-877f-266f2bdaff7f',
     'Arrays and Tuples', 'Working with collections', 'video', 2, 10, true, NULL, '[]'),
    ('4e67bca7-37ac-5c72-b1a0-b21c030f57d3', 3006, '40c27cbe-ac86-5eb7-877f-266f2bdaff7f',
     'Type Inference', 'How TypeScript infers types', 'article', 3, 8, true, NULL, '[]'),
    ('31e9c763-1767-59e8-ad6c-3cd6c47d1655', 3007, '40c27cbe-ac86-5eb7-877f-266f2bdaff7f',
     'Knowledge Check: Basic Types', 'Test your understanding', 'quiz', 4, 15, true, NULL, '[]')
ON CONFLICT DO NOTHING;

-- TypeScript Module 3 Lessons
INSERT INTO lessons (id, strapi_id, module_id, title, description, content_type, order_index, duration_minutes, is_mandatory, video_url, resources)
VALUES 
    ('daf37af8-bdee-58f5-bdfc-7416148445b1', 3008, '34f4177c-91e8-50c6-b67e-4bccb1d72704',
     'Defining Interfaces', 'Creating type contracts', 'video', 1, 15, true, NULL, '[]'),
    ('546d7947-599b-5249-9916-54adc9e5c23c', 3009, '34f4177c-91e8-50c6-b67e-4bccb1d72704',
     'Type Aliases vs Interfaces', 'When to use each', 'video', 2, 12, true, NULL, '[]'),
    ('bb855e04-6460-5e2a-aab5-5bd8762db689', 3010, '34f4177c-91e8-50c6-b67e-4bccb1d72704',
     'Optional and Readonly Properties', 'Flexible type definitions', 'video', 3, 10, true, NULL, '[]'),
    ('be5dd032-989b-55a1-8030-066114d5cedd', 3011, '34f4177c-91e8-50c6-b67e-4bccb1d72704',
     'Hands-on: Building Type Definitions', 'Practice exercise', 'interactive', 4, 13, true, NULL, '[]')
ON CONFLICT DO NOTHING;

-- TypeScript Module 4 Lessons
INSERT INTO lessons (id, strapi_id, module_id, title, description, content_type, order_index, duration_minutes, is_mandatory, video_url, resources)
VALUES 
    ('fd66b4c9-c160-51b3-a283-fae967f7c1d6', 3012, '6d800e70-c920-5acf-a2a3-dbb93edf0549',
     'Introduction to Generics', 'Why generics matter', 'video', 1, 15, true, NULL, '[]'),
    ('ca116900-4501-5f20-8497-5b733058928b', 3013, '6d800e70-c920-5acf-a2a3-dbb93edf0549',
     'Generic Functions', 'Type-safe reusable functions', 'video', 2, 15, true, NULL, '[]'),
    ('8bf69d7c-ddfa-5f2b-94df-45ba07f09f52', 3014, '6d800e70-c920-5acf-a2a3-dbb93edf0549',
     'Generic Classes and Interfaces', 'Building reusable components', 'video', 3, 12, true, NULL, '[]'),
    ('a3f83f33-614b-5acf-9a34-c0c7a844440d', 3015, '6d800e70-c920-5acf-a2a3-dbb93edf0549',
     'Final Project: TypeScript Application', 'Build a complete app', 'interactive', 4, 13, true, NULL, '[]')
ON CONFLICT DO NOTHING;

-- React Module 1 Lessons
INSERT INTO lessons (id, strapi_id, module_id, title, description, content_type, order_index, duration_minutes, is_mandatory, video_url, resources)
VALUES 
    ('8e59047c-d805-5ba1-8e10-d185a32715d4', 3021, '6c7ecc90-8c0f-56af-9803-fc50c8098dba',
     'Introduction to React', 'What React is and why use it', 'video', 1, 12, true, NULL, '[]'),
    ('f9c93494-3b36-58c0-8a22-d89ccbd6bfd1', 3022, '6c7ecc90-8c0f-56af-9803-fc50c8098dba',
     'JSX Fundamentals', 'Writing HTML-like syntax in JavaScript', 'video', 2, 15, true, NULL, '[]'),
    ('9205aad8-369f-545e-9f06-bf693d24c680', 3023, '6c7ecc90-8c0f-56af-9803-fc50c8098dba',
     'Creating Your First Component', 'Building functional components', 'interactive', 3, 18, true, NULL, '[]'),
    ('e0e2802d-8556-5dce-a57d-379a97af47ea', 3024, '6c7ecc90-8c0f-56af-9803-fc50c8098dba',
     'Component Composition', 'Building complex UIs from simple parts', 'video', 4, 15, true, NULL, '[]')
ON CONFLICT DO NOTHING;

-- Leadership Module 1 Lessons
INSERT INTO lessons (id, strapi_id, module_id, title, description, content_type, order_index, duration_minutes, is_mandatory, video_url, resources)
VALUES 
    ('f2529443-cea9-5789-a2d1-301b78e23f90', 3041, '2af1f190-880e-557e-93ca-93d796f400fd',
     'The Leadership Journey', 'From individual contributor to leader', 'video', 1, 12, true, NULL, '[]'),
    ('1114e92e-8f5e-5b3b-99aa-b9ee4fcd333b', 3042, '2af1f190-880e-557e-93ca-93d796f400fd',
     'Leadership Styles', 'Finding your authentic style', 'video', 2, 15, true, NULL, '[]'),
    ('5722a522-d1da-5501-b951-e33f6963db5e', 3043, '2af1f190-880e-557e-93ca-93d796f400fd',
     'Case Study: Leadership in Action', 'Real-world scenarios', 'interactive', 3, 18, true, NULL, '[]')
ON CONFLICT DO NOTHING;

-- Cybersecurity Module 1 Lessons
INSERT INTO lessons (id, strapi_id, module_id, title, description, content_type, order_index, duration_minutes, is_mandatory, video_url, resources)
VALUES 
    ('ac1f153b-397f-590c-9cbd-a7d2dc68497f', 3051, 'f05215f9-3dba-56cf-9e45-9ad185ac1cbf',
     'Why Security Matters', 'The impact of security breaches', 'video', 1, 10, true, NULL, '[]'),
    ('6f66e4ee-9fc8-5f4c-8f3a-74d5d85a3a6c', 3052, 'f05215f9-3dba-56cf-9e45-9ad185ac1cbf',
     'Security Terminology', 'Key concepts and definitions', 'article', 2, 12, true, NULL, '[]'),
    ('0984104c-6317-5947-9dc7-81419007294c', 3053, 'f05215f9-3dba-56cf-9e45-9ad185ac1cbf',
     'The Security Mindset', 'Thinking like a defender', 'video', 3, 13, true, NULL, '[]')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- COHORTS
-- ============================================================================

INSERT INTO cohorts (id, name, description, start_date, end_date, max_capacity, is_active, timezone, meeting_link, welcome_message, created_by, created_at)
VALUES 
    ('c20626d3-4ba4-5499-8684-2501fbc7a304', 
     'Q1 2024 Engineering Onboarding',
     'New hire technical onboarding for engineering team members joining in Q1 2024',
     '2024-01-15', '2024-03-31', 20, true, 'America/New_York', 
     'https://meet.example.com/eng-onboarding',
     'Welcome to the Engineering team! This cohort will help you get up to speed with our tech stack.',
     'a0000001-0000-0000-0000-000000000001',
     NOW() - INTERVAL '60 days'),

    ('b7cc4076-9863-5c75-93b3-7604724f7e18',
     'Leadership Development Program 2024',
     'Intensive leadership training for newly promoted managers and team leads',
     '2024-02-01', '2024-05-31', 15, true, 'America/Chicago',
     'https://meet.example.com/leadership-2024',
     'Congratulations on your promotion! This program will equip you with essential leadership skills.',
     'a0000001-0000-0000-0000-000000000002',
     NOW() - INTERVAL '45 days'),

    ('1822352d-bf67-52fc-8ab0-99b3c11a4f59',
     'Security Awareness Training - All Staff',
     'Mandatory security training for all employees',
     '2024-01-01', '2024-02-28', 100, true, 'UTC',
     NULL,
     'This mandatory training will help protect our company and customer data.',
     'a0000001-0000-0000-0000-000000000001',
     NOW() - INTERVAL '75 days'),

    ('7a05fd24-d4d3-5440-9d0e-dec48e472306',
     'Sales Team Product Training',
     'Product knowledge and technical sales skills for the sales team',
     '2024-02-15', '2024-03-15', 25, true, 'America/Los_Angeles',
     'https://meet.example.com/sales-training',
     'Get ready to become product experts! This training will help you close more deals.',
     'a0000001-0000-0000-0000-000000000002',
     NOW() - INTERVAL '30 days'),

    -- Completed cohort
    ('3dd1e5e9-e10c-54d5-beb8-383061d81efc',
     'Q4 2023 New Hire Orientation',
     'General orientation for Q4 2023 new hires',
     '2023-10-01', '2023-12-15', 30, false, 'America/New_York',
     NULL,
     'Welcome to the company!',
     'a0000001-0000-0000-0000-000000000001',
     NOW() - INTERVAL '120 days')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- COHORT INSTRUCTORS
-- ============================================================================

INSERT INTO cohort_instructors (cohort_id, instructor_id, is_primary)
VALUES 
    ('c20626d3-4ba4-5499-8684-2501fbc7a304', '096d6dba-8c2d-516e-9c17-3ec0d7a55dc0', true),
    ('c20626d3-4ba4-5499-8684-2501fbc7a304', 'cd4013e3-dbb5-565f-ae04-191bb0fce7d8', false),
    ('b7cc4076-9863-5c75-93b3-7604724f7e18', 'ff6cfeae-62c9-58b2-ad61-9009e94b4b7f', true),
    ('1822352d-bf67-52fc-8ab0-99b3c11a4f59', '0c75a848-a15b-592d-852d-9b5fe54295be', true),
    ('7a05fd24-d4d3-5440-9d0e-dec48e472306', '096d6dba-8c2d-516e-9c17-3ec0d7a55dc0', true),
    ('7a05fd24-d4d3-5440-9d0e-dec48e472306', 'ff6cfeae-62c9-58b2-ad61-9009e94b4b7f', false),
    ('3dd1e5e9-e10c-54d5-beb8-383061d81efc', '096d6dba-8c2d-516e-9c17-3ec0d7a55dc0', true)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- COHORT MEMBERS
-- ============================================================================

INSERT INTO cohort_members (cohort_id, user_id, joined_at)
VALUES 
    -- Engineering Onboarding
    ('c20626d3-4ba4-5499-8684-2501fbc7a304', '5dabd042-9f70-593f-ba47-d8ed05d6acff', NOW() - INTERVAL '55 days'),
    ('c20626d3-4ba4-5499-8684-2501fbc7a304', '4418d54e-2c5b-5fe9-814d-98d3ab922571', NOW() - INTERVAL '55 days'),
    ('c20626d3-4ba4-5499-8684-2501fbc7a304', 'a729cfdf-de9c-5f6b-bdd1-7c556457ec2a', NOW() - INTERVAL '50 days'),
    ('c20626d3-4ba4-5499-8684-2501fbc7a304', '7da0ec10-15b3-5b49-b7c7-7f702dfa265a', NOW() - INTERVAL '45 days'),

    -- Leadership Program
    ('b7cc4076-9863-5c75-93b3-7604724f7e18', '52a97a28-49c8-522a-b409-0bf70eae25a8', NOW() - INTERVAL '40 days'),
    ('b7cc4076-9863-5c75-93b3-7604724f7e18', '526be842-0932-527f-89f4-5f11513d64ec', NOW() - INTERVAL '40 days'),
    ('b7cc4076-9863-5c75-93b3-7604724f7e18', '38c33dd8-cec0-54d1-8b89-6f06eb4bc59b', NOW() - INTERVAL '35 days'),

    -- Security Training (most employees)
    ('1822352d-bf67-52fc-8ab0-99b3c11a4f59', '5dabd042-9f70-593f-ba47-d8ed05d6acff', NOW() - INTERVAL '70 days'),
    ('1822352d-bf67-52fc-8ab0-99b3c11a4f59', '3fdb0ad0-2272-5334-a3be-e8b78f98d273', NOW() - INTERVAL '70 days'),
    ('1822352d-bf67-52fc-8ab0-99b3c11a4f59', 'beb6ff27-d172-5c06-814c-522800cbe594', NOW() - INTERVAL '70 days'),
    ('1822352d-bf67-52fc-8ab0-99b3c11a4f59', '52a97a28-49c8-522a-b409-0bf70eae25a8', NOW() - INTERVAL '70 days'),
    ('1822352d-bf67-52fc-8ab0-99b3c11a4f59', '4418d54e-2c5b-5fe9-814d-98d3ab922571', NOW() - INTERVAL '70 days'),
    ('1822352d-bf67-52fc-8ab0-99b3c11a4f59', '2c8a2c3f-0d6f-5021-8087-7a705e61f538', NOW() - INTERVAL '68 days'),
    ('1822352d-bf67-52fc-8ab0-99b3c11a4f59', '526be842-0932-527f-89f4-5f11513d64ec', NOW() - INTERVAL '68 days'),
    ('1822352d-bf67-52fc-8ab0-99b3c11a4f59', 'c03d50b3-fdc5-52a9-bdba-95d28c5a2c85', NOW() - INTERVAL '65 days'),

    -- Sales Training
    ('7a05fd24-d4d3-5440-9d0e-dec48e472306', 'beb6ff27-d172-5c06-814c-522800cbe594', NOW() - INTERVAL '25 days'),
    ('7a05fd24-d4d3-5440-9d0e-dec48e472306', 'c03d50b3-fdc5-52a9-bdba-95d28c5a2c85', NOW() - INTERVAL '25 days')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- COHORT COURSES
-- ============================================================================

INSERT INTO cohort_courses (cohort_id, course_id, due_date, is_mandatory)
VALUES 
    -- Engineering Onboarding
    ('c20626d3-4ba4-5499-8684-2501fbc7a304', 'c0000001-0000-0000-0000-000000000001', '2024-02-15', true),
    ('c20626d3-4ba4-5499-8684-2501fbc7a304', 'c0000001-0000-0000-0000-000000000002', '2024-03-15', true),
    ('c20626d3-4ba4-5499-8684-2501fbc7a304', 'c0000001-0000-0000-0000-000000000007', '2024-02-01', true),

    -- Leadership Program
    ('b7cc4076-9863-5c75-93b3-7604724f7e18', 'c0000001-0000-0000-0000-000000000005', '2024-04-30', true),
    ('b7cc4076-9863-5c75-93b3-7604724f7e18', 'c0000001-0000-0000-0000-000000000006', '2024-03-31', true),

    -- Security Training
    ('1822352d-bf67-52fc-8ab0-99b3c11a4f59', 'c0000001-0000-0000-0000-000000000007', '2024-02-15', true),
    ('1822352d-bf67-52fc-8ab0-99b3c11a4f59', 'c0000001-0000-0000-0000-000000000008', '2024-02-28', true),

    -- Sales Training
    ('7a05fd24-d4d3-5440-9d0e-dec48e472306', 'c0000001-0000-0000-0000-000000000006', '2024-03-01', true),
    ('7a05fd24-d4d3-5440-9d0e-dec48e472306', 'c0000001-0000-0000-0000-000000000009', '2024-03-15', false)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- COHORT SCHEDULES
-- ============================================================================

INSERT INTO cohort_schedules (cohort_id, title, description, meeting_url, meeting_platform, timezone, start_time, end_time, is_recurring, location, created_by)
VALUES 
    ('c20626d3-4ba4-5499-8684-2501fbc7a304', 'Weekly Check-in', 'Weekly progress review and Q&A session',
     'https://meet.example.com/eng-weekly', 'Google Meet', 'America/New_York',
     NOW() + INTERVAL '2 days', NOW() + INTERVAL '2 days' + INTERVAL '1 hour', true, NULL,
     '096d6dba-8c2d-516e-9c17-3ec0d7a55dc0'),
    ('b7cc4076-9863-5c75-93b3-7604724f7e18', 'Leadership Workshop', 'In-person leadership workshop',
     NULL, NULL, 'America/Chicago',
     NOW() + INTERVAL '7 days', NOW() + INTERVAL '7 days' + INTERVAL '4 hours', false, 'Conference Room A',
     'ff6cfeae-62c9-58b2-ad61-9009e94b4b7f'),
    ('7a05fd24-d4d3-5440-9d0e-dec48e472306', 'Product Demo Session', 'Live product demonstration',
     'https://meet.example.com/sales-demo', 'Zoom', 'America/Los_Angeles',
     NOW() + INTERVAL '3 days', NOW() + INTERVAL '3 days' + INTERVAL '2 hours', false, NULL,
     '096d6dba-8c2d-516e-9c17-3ec0d7a55dc0')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- ENROLLMENTS
-- ============================================================================

INSERT INTO enrollments (id, user_id, course_id, cohort_id, status, progress, enrolled_at, started_at, completed_at, due_date, last_accessed_at, score, grade)
VALUES 
    -- Larry Patterson (demo_learner) - Engineering Onboarding
    ('e0000001-0000-0000-0000-000000000001', '5dabd042-9f70-593f-ba47-d8ed05d6acff', 'c0000001-0000-0000-0000-000000000001', 
     'c20626d3-4ba4-5499-8684-2501fbc7a304', 'in_progress', 65, 
     NOW() - INTERVAL '50 days', NOW() - INTERVAL '48 days', NULL, NOW() + INTERVAL '15 days', NOW() - INTERVAL '1 day', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000002', '5dabd042-9f70-593f-ba47-d8ed05d6acff', 'c0000001-0000-0000-0000-000000000002',
     'c20626d3-4ba4-5499-8684-2501fbc7a304', 'not_started', 0,
     NOW() - INTERVAL '50 days', NULL, NULL, NOW() + INTERVAL '45 days', NULL, NULL, NULL),
    ('e0000001-0000-0000-0000-000000000003', '5dabd042-9f70-593f-ba47-d8ed05d6acff', 'c0000001-0000-0000-0000-000000000007',
     '1822352d-bf67-52fc-8ab0-99b3c11a4f59', 'completed', 100,
     NOW() - INTERVAL '65 days', NOW() - INTERVAL '64 days', NOW() - INTERVAL '55 days', NOW() - INTERVAL '50 days', NOW() - INTERVAL '55 days', 92.5, 'A'),

    -- Emma Wilson - Marketing
    ('e0000001-0000-0000-0000-000000000004', '3fdb0ad0-2272-5334-a3be-e8b78f98d273', 'c0000001-0000-0000-0000-000000000006',
     NULL, 'completed', 100,
     NOW() - INTERVAL '40 days', NOW() - INTERVAL '38 days', NOW() - INTERVAL '20 days', NULL, NOW() - INTERVAL '20 days', 88.0, 'B+'),
    ('e0000001-0000-0000-0000-000000000005', '3fdb0ad0-2272-5334-a3be-e8b78f98d273', 'c0000001-0000-0000-0000-000000000007',
     '1822352d-bf67-52fc-8ab0-99b3c11a4f59', 'completed', 100,
     NOW() - INTERVAL '68 days', NOW() - INTERVAL '67 days', NOW() - INTERVAL '50 days', NOW() - INTERVAL '45 days', NOW() - INTERVAL '50 days', 95.0, 'A'),
    ('e0000001-0000-0000-0000-000000000006', '3fdb0ad0-2272-5334-a3be-e8b78f98d273', 'c0000001-0000-0000-0000-000000000009',
     NULL, 'in_progress', 35,
     NOW() - INTERVAL '15 days', NOW() - INTERVAL '12 days', NULL, NOW() + INTERVAL '30 days', NOW() - INTERVAL '2 days', NULL, NULL),

    -- Michael Brown - Sales
    ('e0000001-0000-0000-0000-000000000007', 'beb6ff27-d172-5c06-814c-522800cbe594', 'c0000001-0000-0000-0000-000000000007',
     '1822352d-bf67-52fc-8ab0-99b3c11a4f59', 'in_progress', 50,
     NOW() - INTERVAL '68 days', NOW() - INTERVAL '60 days', NULL, NOW() - INTERVAL '5 days', NOW() - INTERVAL '3 days', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000008', 'beb6ff27-d172-5c06-814c-522800cbe594', 'c0000001-0000-0000-0000-000000000006',
     '7a05fd24-d4d3-5440-9d0e-dec48e472306', 'in_progress', 20,
     NOW() - INTERVAL '20 days', NOW() - INTERVAL '15 days', NULL, NOW() + INTERVAL '10 days', NOW() - INTERVAL '5 days', NULL, NULL),

    -- Jessica Davis - HR/Leadership
    ('e0000001-0000-0000-0000-000000000009', '52a97a28-49c8-522a-b409-0bf70eae25a8', 'c0000001-0000-0000-0000-000000000005',
     'b7cc4076-9863-5c75-93b3-7604724f7e18', 'in_progress', 45,
     NOW() - INTERVAL '35 days', NOW() - INTERVAL '32 days', NULL, NOW() + INTERVAL '60 days', NOW() - INTERVAL '1 day', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000010', '52a97a28-49c8-522a-b409-0bf70eae25a8', 'c0000001-0000-0000-0000-000000000006',
     'b7cc4076-9863-5c75-93b3-7604724f7e18', 'completed', 100,
     NOW() - INTERVAL '35 days', NOW() - INTERVAL '33 days', NOW() - INTERVAL '15 days', NOW() + INTERVAL '30 days', NOW() - INTERVAL '15 days', 90.0, 'A-'),
    ('e0000001-0000-0000-0000-000000000011', '52a97a28-49c8-522a-b409-0bf70eae25a8', 'c0000001-0000-0000-0000-000000000007',
     '1822352d-bf67-52fc-8ab0-99b3c11a4f59', 'completed', 100,
     NOW() - INTERVAL '68 days', NOW() - INTERVAL '66 days', NOW() - INTERVAL '52 days', NOW() - INTERVAL '45 days', NOW() - INTERVAL '52 days', 87.5, 'B+'),

    -- David Chen - Senior Engineer
    ('e0000001-0000-0000-0000-000000000012', '4418d54e-2c5b-5fe9-814d-98d3ab922571', 'c0000001-0000-0000-0000-000000000001',
     'c20626d3-4ba4-5499-8684-2501fbc7a304', 'completed', 100,
     NOW() - INTERVAL '50 days', NOW() - INTERVAL '48 days', NOW() - INTERVAL '25 days', NOW() + INTERVAL '15 days', NOW() - INTERVAL '25 days', 98.0, 'A+'),
    ('e0000001-0000-0000-0000-000000000013', '4418d54e-2c5b-5fe9-814d-98d3ab922571', 'c0000001-0000-0000-0000-000000000002',
     'c20626d3-4ba4-5499-8684-2501fbc7a304', 'in_progress', 80,
     NOW() - INTERVAL '50 days', NOW() - INTERVAL '25 days', NULL, NOW() + INTERVAL '45 days', NOW() - INTERVAL '1 day', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000014', '4418d54e-2c5b-5fe9-814d-98d3ab922571', 'c0000001-0000-0000-0000-000000000003',
     NULL, 'in_progress', 60,
     NOW() - INTERVAL '30 days', NOW() - INTERVAL '28 days', NULL, NOW() + INTERVAL '30 days', NOW() - INTERVAL '2 days', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000015', '4418d54e-2c5b-5fe9-814d-98d3ab922571', 'c0000001-0000-0000-0000-000000000007',
     '1822352d-bf67-52fc-8ab0-99b3c11a4f59', 'completed', 100,
     NOW() - INTERVAL '68 days', NOW() - INTERVAL '67 days', NOW() - INTERVAL '58 days', NOW() - INTERVAL '50 days', NOW() - INTERVAL '58 days', 100.0, 'A+'),

    -- Amanda Taylor - Finance
    ('e0000001-0000-0000-0000-000000000016', '2c8a2c3f-0d6f-5021-8087-7a705e61f538', 'c0000001-0000-0000-0000-000000000010',
     NULL, 'in_progress', 70,
     NOW() - INTERVAL '20 days', NOW() - INTERVAL '18 days', NULL, NOW() + INTERVAL '25 days', NOW() - INTERVAL '1 day', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000017', '2c8a2c3f-0d6f-5021-8087-7a705e61f538', 'c0000001-0000-0000-0000-000000000007',
     '1822352d-bf67-52fc-8ab0-99b3c11a4f59', 'completed', 100,
     NOW() - INTERVAL '65 days', NOW() - INTERVAL '63 days', NOW() - INTERVAL '48 days', NOW() - INTERVAL '45 days', NOW() - INTERVAL '48 days', 82.0, 'B'),

    -- Chris Johnson - Operations/Leadership
    ('e0000001-0000-0000-0000-000000000018', '526be842-0932-527f-89f4-5f11513d64ec', 'c0000001-0000-0000-0000-000000000005',
     'b7cc4076-9863-5c75-93b3-7604724f7e18', 'in_progress', 30,
     NOW() - INTERVAL '35 days', NOW() - INTERVAL '28 days', NULL, NOW() + INTERVAL '60 days', NOW() - INTERVAL '4 days', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000019', '526be842-0932-527f-89f4-5f11513d64ec', 'c0000001-0000-0000-0000-000000000007',
     '1822352d-bf67-52fc-8ab0-99b3c11a4f59', 'completed', 100,
     NOW() - INTERVAL '65 days', NOW() - INTERVAL '62 days', NOW() - INTERVAL '45 days', NOW() - INTERVAL '45 days', NOW() - INTERVAL '45 days', 78.0, 'C+'),

    -- Nicole Martinez - Customer Success
    ('e0000001-0000-0000-0000-000000000020', 'c03d50b3-fdc5-52a9-bdba-95d28c5a2c85', 'c0000001-0000-0000-0000-000000000006',
     '7a05fd24-d4d3-5440-9d0e-dec48e472306', 'in_progress', 55,
     NOW() - INTERVAL '22 days', NOW() - INTERVAL '20 days', NULL, NOW() + INTERVAL '8 days', NOW() - INTERVAL '1 day', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000021', 'c03d50b3-fdc5-52a9-bdba-95d28c5a2c85', 'c0000001-0000-0000-0000-000000000007',
     '1822352d-bf67-52fc-8ab0-99b3c11a4f59', 'overdue', 40,
     NOW() - INTERVAL '62 days', NOW() - INTERVAL '55 days', NULL, NOW() - INTERVAL '10 days', NOW() - INTERVAL '15 days', NULL, NULL),

    -- Additional enrollments for variety
    ('e0000001-0000-0000-0000-000000000022', 'a729cfdf-de9c-5f6b-bdd1-7c556457ec2a', 'c0000001-0000-0000-0000-000000000001',
     'c20626d3-4ba4-5499-8684-2501fbc7a304', 'in_progress', 40,
     NOW() - INTERVAL '45 days', NOW() - INTERVAL '40 days', NULL, NOW() + INTERVAL '15 days', NOW() - INTERVAL '3 days', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000023', '7da0ec10-15b3-5b49-b7c7-7f702dfa265a', 'c0000001-0000-0000-0000-000000000001',
     'c20626d3-4ba4-5499-8684-2501fbc7a304', 'not_started', 0,
     NOW() - INTERVAL '40 days', NULL, NULL, NOW() + INTERVAL '15 days', NULL, NULL, NULL),
    ('e0000001-0000-0000-0000-000000000024', '38c33dd8-cec0-54d1-8b89-6f06eb4bc59b', 'c0000001-0000-0000-0000-000000000005',
     'b7cc4076-9863-5c75-93b3-7604724f7e18', 'in_progress', 15,
     NOW() - INTERVAL '30 days', NOW() - INTERVAL '25 days', NULL, NOW() + INTERVAL '60 days', NOW() - INTERVAL '5 days', NULL, NULL)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- ACHIEVEMENTS
-- ============================================================================

INSERT INTO achievements (id, name, description, icon_url, points, criteria, is_active)
VALUES 
    ('129b6a3e-7e53-5992-9817-af7dc9155f8c', 'First Steps', 
     'Complete your first lesson', NULL, 10, '{"type": "lesson_count", "count": 1}', true),
    ('87bbbfa2-4128-59a6-bd9a-802f35e379ec', 'Getting Started',
     'Complete your first module', NULL, 25, '{"type": "module_count", "count": 1}', true),
    ('7a99c4e3-1b40-5588-af57-219fe70d2933', 'Course Completer',
     'Complete your first course', NULL, 50, '{"type": "course_count", "count": 1}', true),
    ('eb06d1b0-7a90-5bfb-a601-cf87ed3d2e46', 'Knowledge Seeker',
     'Enroll in 5 different courses', NULL, 30, '{"type": "enrollment_count", "count": 5}', true),
    ('ba77e10c-5e32-5b3c-bf39-bb9e19f3bc12', 'Fast Learner',
     'Complete a course before its due date', NULL, 40, '{"type": "early_completion"}', true),
    ('afd95bf0-3581-5d9c-b89b-814857253d92', 'Perfect Score',
     'Score 100% on any assessment', NULL, 35, '{"type": "perfect_score"}', true),
    ('a29d423b-fca3-56d7-af3c-f154b89390b8', 'Dedicated Learner',
     'Complete 5 courses', NULL, 100, '{"type": "course_count", "count": 5}', true),
    ('4e4a4dc6-567f-5403-a0d3-60fb30e50b88', 'Security Champion',
     'Complete all security courses', NULL, 75, '{"type": "category_complete", "category": "Security"}', true),
    ('3c38d0d4-746f-5274-81bd-8eb674ed9fcf', 'Leadership Ready',
     'Complete the Leadership Fundamentals course', NULL, 60, '{"type": "specific_course", "course_id": "c0000001-0000-0000-0000-000000000005"}', true),
    ('aa7a91e0-ac73-577e-81ad-7279f089b511', 'Tech Wizard',
     'Complete all development courses', NULL, 150, '{"type": "category_complete", "category": "Development"}', true)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- USER ACHIEVEMENTS
-- ============================================================================

INSERT INTO user_achievements (user_id, achievement_id, earned_at, metadata)
VALUES 
    -- Larry Patterson
    ('5dabd042-9f70-593f-ba47-d8ed05d6acff', '129b6a3e-7e53-5992-9817-af7dc9155f8c', NOW() - INTERVAL '47 days', '{}'),
    ('5dabd042-9f70-593f-ba47-d8ed05d6acff', '87bbbfa2-4128-59a6-bd9a-802f35e379ec', NOW() - INTERVAL '40 days', '{}'),
    ('5dabd042-9f70-593f-ba47-d8ed05d6acff', '7a99c4e3-1b40-5588-af57-219fe70d2933', NOW() - INTERVAL '55 days', '{"course": "Cybersecurity Essentials"}'),

    -- Emma Wilson
    ('3fdb0ad0-2272-5334-a3be-e8b78f98d273', '129b6a3e-7e53-5992-9817-af7dc9155f8c', NOW() - INTERVAL '66 days', '{}'),
    ('3fdb0ad0-2272-5334-a3be-e8b78f98d273', '87bbbfa2-4128-59a6-bd9a-802f35e379ec', NOW() - INTERVAL '60 days', '{}'),
    ('3fdb0ad0-2272-5334-a3be-e8b78f98d273', '7a99c4e3-1b40-5588-af57-219fe70d2933', NOW() - INTERVAL '50 days', '{}'),
    ('3fdb0ad0-2272-5334-a3be-e8b78f98d273', '4e4a4dc6-567f-5403-a0d3-60fb30e50b88', NOW() - INTERVAL '50 days', '{}'),

    -- David Chen
    ('4418d54e-2c5b-5fe9-814d-98d3ab922571', '129b6a3e-7e53-5992-9817-af7dc9155f8c', NOW() - INTERVAL '47 days', '{}'),
    ('4418d54e-2c5b-5fe9-814d-98d3ab922571', '87bbbfa2-4128-59a6-bd9a-802f35e379ec', NOW() - INTERVAL '40 days', '{}'),
    ('4418d54e-2c5b-5fe9-814d-98d3ab922571', '7a99c4e3-1b40-5588-af57-219fe70d2933', NOW() - INTERVAL '25 days', '{}'),
    ('4418d54e-2c5b-5fe9-814d-98d3ab922571', 'eb06d1b0-7a90-5bfb-a601-cf87ed3d2e46', NOW() - INTERVAL '28 days', '{}'),
    ('4418d54e-2c5b-5fe9-814d-98d3ab922571', 'ba77e10c-5e32-5b3c-bf39-bb9e19f3bc12', NOW() - INTERVAL '25 days', '{}'),
    ('4418d54e-2c5b-5fe9-814d-98d3ab922571', 'afd95bf0-3581-5d9c-b89b-814857253d92', NOW() - INTERVAL '58 days', '{}'),
    ('4418d54e-2c5b-5fe9-814d-98d3ab922571', '4e4a4dc6-567f-5403-a0d3-60fb30e50b88', NOW() - INTERVAL '58 days', '{}'),

    -- Jessica Davis
    ('52a97a28-49c8-522a-b409-0bf70eae25a8', '129b6a3e-7e53-5992-9817-af7dc9155f8c', NOW() - INTERVAL '65 days', '{}'),
    ('52a97a28-49c8-522a-b409-0bf70eae25a8', '87bbbfa2-4128-59a6-bd9a-802f35e379ec', NOW() - INTERVAL '58 days', '{}'),
    ('52a97a28-49c8-522a-b409-0bf70eae25a8', '7a99c4e3-1b40-5588-af57-219fe70d2933', NOW() - INTERVAL '15 days', '{}')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- CERTIFICATES
-- ============================================================================

INSERT INTO certificates (id, user_id, course_id, enrollment_id, certificate_number, status, issued_at, expires_at, metadata)
VALUES 
    ('4dfe3d9e-a2a6-5907-9eea-d739bfcfb96e', '5dabd042-9f70-593f-ba47-d8ed05d6acff', 'c0000001-0000-0000-0000-000000000007',
     'e0000001-0000-0000-0000-000000000003', 'CERT-20240115-A1B2C3D4', 'issued', 
     NOW() - INTERVAL '55 days', NULL, '{"score": 92.5, "grade": "A"}'),

    ('44949893-e693-5499-b071-b889ea54a0c3', '3fdb0ad0-2272-5334-a3be-e8b78f98d273', 'c0000001-0000-0000-0000-000000000006',
     'e0000001-0000-0000-0000-000000000004', 'CERT-20240120-E5F6G7H8', 'issued',
     NOW() - INTERVAL '20 days', NULL, '{"score": 88.0, "grade": "B+"}'),
    ('8eafe1b6-592a-5e78-8630-2c1bb671a27f', '3fdb0ad0-2272-5334-a3be-e8b78f98d273', 'c0000001-0000-0000-0000-000000000007',
     'e0000001-0000-0000-0000-000000000005', 'CERT-20240112-I9J0K1L2', 'issued',
     NOW() - INTERVAL '50 days', NULL, '{"score": 95.0, "grade": "A"}'),

    ('c2d0c473-1cb3-5be9-b0e0-7715f45f5f9b', '52a97a28-49c8-522a-b409-0bf70eae25a8', 'c0000001-0000-0000-0000-000000000006',
     'e0000001-0000-0000-0000-000000000010', 'CERT-20240125-M3N4O5P6', 'issued',
     NOW() - INTERVAL '15 days', NULL, '{"score": 90.0, "grade": "A-"}'),
    ('af773f86-149c-567a-865e-a2d4c39fe26c', '52a97a28-49c8-522a-b409-0bf70eae25a8', 'c0000001-0000-0000-0000-000000000007',
     'e0000001-0000-0000-0000-000000000011', 'CERT-20240110-Q7R8S9T0', 'issued',
     NOW() - INTERVAL '52 days', NULL, '{"score": 87.5, "grade": "B+"}'),

    ('83062252-7231-5bab-9757-b75b46401fc3', '4418d54e-2c5b-5fe9-814d-98d3ab922571', 'c0000001-0000-0000-0000-000000000001',
     'e0000001-0000-0000-0000-000000000012', 'CERT-20240128-U1V2W3X4', 'issued',
     NOW() - INTERVAL '25 days', NULL, '{"score": 98.0, "grade": "A+"}'),
    ('35d07380-c80a-527c-9e5f-b9afa7d9ea9b', '4418d54e-2c5b-5fe9-814d-98d3ab922571', 'c0000001-0000-0000-0000-000000000007',
     'e0000001-0000-0000-0000-000000000015', 'CERT-20240108-Y5Z6A7B8', 'issued',
     NOW() - INTERVAL '58 days', NULL, '{"score": 100.0, "grade": "A+"}'),

    ('9896a0fa-3faa-5003-b9a1-abbb5ba805be', '2c8a2c3f-0d6f-5021-8087-7a705e61f538', 'c0000001-0000-0000-0000-000000000007',
     'e0000001-0000-0000-0000-000000000017', 'CERT-20240115-C9D0E1F2', 'issued',
     NOW() - INTERVAL '48 days', NULL, '{"score": 82.0, "grade": "B"}'),

    ('0cacbb88-24e8-570a-9e78-698d529e3048', '526be842-0932-527f-89f4-5f11513d64ec', 'c0000001-0000-0000-0000-000000000007',
     'e0000001-0000-0000-0000-000000000019', 'CERT-20240118-G3H4I5J6', 'issued',
     NOW() - INTERVAL '45 days', NULL, '{"score": 78.0, "grade": "C+"}')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- CERTIFICATE ASSETS
-- ============================================================================

INSERT INTO certificate_assets (certificate_id, file_type, file_name, file_path, file_size_bytes, verification_code, is_primary)
VALUES 
    ('4dfe3d9e-a2a6-5907-9eea-d739bfcfb96e', 'pdf', 'certificate_CERT-20240115-A1B2C3D4.pdf', 
     '/certificates/2024/01/CERT-20240115-A1B2C3D4.pdf', 245678, 'VER-A1B2C3D4E5F6', true),
    ('83062252-7231-5bab-9757-b75b46401fc3', 'pdf', 'certificate_CERT-20240128-U1V2W3X4.pdf',
     '/certificates/2024/01/CERT-20240128-U1V2W3X4.pdf', 251234, 'VER-U1V2W3X4Y5Z6', true),
    ('35d07380-c80a-527c-9e5f-b9afa7d9ea9b', 'pdf', 'certificate_CERT-20240108-Y5Z6A7B8.pdf',
     '/certificates/2024/01/CERT-20240108-Y5Z6A7B8.pdf', 248901, 'VER-Y5Z6A7B8C9D0', true)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- NOTIFICATIONS
-- ============================================================================

INSERT INTO notifications (user_id, type, title, message, link, is_read, read_at, metadata, created_at)
VALUES 
    -- Larry Patterson notifications
    ('5dabd042-9f70-593f-ba47-d8ed05d6acff', 'enrollment', 'New Course Assigned',
     'You have been enrolled in "Introduction to TypeScript" as part of the Engineering Onboarding cohort.',
     '/my-learning', false, NULL, '{"course_id": "c0000001-0000-0000-0000-000000000001"}', NOW() - INTERVAL '50 days'),
    ('5dabd042-9f70-593f-ba47-d8ed05d6acff', 'deadline', 'Upcoming Deadline',
     'Your TypeScript course is due in 15 days. You are currently at 65% progress.',
     '/course/c0000001-0000-0000-0000-000000000001', false, NULL, '{}', NOW() - INTERVAL '1 day'),
    ('5dabd042-9f70-593f-ba47-d8ed05d6acff', 'achievement', 'Achievement Unlocked!',
     'Congratulations! You earned the "Course Completer" badge for completing Cybersecurity Essentials.',
     '/achievements', true, NOW() - INTERVAL '54 days', '{}', NOW() - INTERVAL '55 days'),

    -- Emma Wilson notifications
    ('3fdb0ad0-2272-5334-a3be-e8b78f98d273', 'completion', 'Course Completed!',
     'You have successfully completed "Effective Communication". Your certificate is ready.',
     '/certificates', true, NOW() - INTERVAL '19 days', '{}', NOW() - INTERVAL '20 days'),
    ('3fdb0ad0-2272-5334-a3be-e8b78f98d273', 'achievement', 'Security Champion!',
     'You have earned the "Security Champion" badge for completing all security courses.',
     '/achievements', true, NOW() - INTERVAL '49 days', '{}', NOW() - INTERVAL '50 days'),

    -- David Chen notifications
    ('4418d54e-2c5b-5fe9-814d-98d3ab922571', 'completion', 'Course Completed!',
     'Excellent work! You completed "Introduction to TypeScript" with a perfect score.',
     '/certificates', true, NOW() - INTERVAL '24 days', '{}', NOW() - INTERVAL '25 days'),
    ('4418d54e-2c5b-5fe9-814d-98d3ab922571', 'achievement', 'Perfect Score!',
     'Amazing! You scored 100% on the Cybersecurity Essentials assessment.',
     '/achievements', true, NOW() - INTERVAL '57 days', '{}', NOW() - INTERVAL '58 days'),

    -- Nicole Martinez - overdue notification
    ('c03d50b3-fdc5-52a9-bdba-95d28c5a2c85', 'deadline', 'Course Overdue',
     'Your "Cybersecurity Essentials" course is now overdue. Please complete it as soon as possible.',
     '/course/c0000001-0000-0000-0000-000000000007', false, NULL, '{"days_overdue": 10}', NOW() - INTERVAL '10 days'),

    -- Announcement notifications
    ('5dabd042-9f70-593f-ba47-d8ed05d6acff', 'announcement', 'Welcome to Engineering Onboarding!',
     'Dr. James Wilson has posted a new announcement for your cohort.',
     '/announcements', true, NOW() - INTERVAL '49 days', '{}', NOW() - INTERVAL '50 days'),
    ('52a97a28-49c8-522a-b409-0bf70eae25a8', 'announcement', 'Leadership Workshop Reminder',
     'Don''t forget: the in-person Leadership Workshop is scheduled for next week.',
     '/cohort/ch000001-0000-0000-0000-000000000002', false, NULL, '{}', NOW() - INTERVAL '2 days')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- INSTRUCTOR ANNOUNCEMENTS
-- ============================================================================

INSERT INTO instructor_announcements (instructor_id, cohort_id, course_id, title, content, is_pinned, is_published, priority, published_at)
VALUES 
    ('096d6dba-8c2d-516e-9c17-3ec0d7a55dc0', 'c20626d3-4ba4-5499-8684-2501fbc7a304', NULL,
     'Welcome to Engineering Onboarding!',
     'Welcome to the Q1 2024 Engineering Onboarding cohort! I''m excited to guide you through this learning journey. Please start with the TypeScript course and don''t hesitate to reach out with questions.',
     true, true, 1, NOW() - INTERVAL '55 days'),
    ('096d6dba-8c2d-516e-9c17-3ec0d7a55dc0', 'c20626d3-4ba4-5499-8684-2501fbc7a304', NULL,
     'Weekly Check-in Reminder',
     'Just a reminder that our weekly check-in session is every Wednesday at 2pm EST. Join link: https://meet.example.com/eng-weekly',
     false, true, 0, NOW() - INTERVAL '7 days'),
    ('ff6cfeae-62c9-58b2-ad61-9009e94b4b7f', 'b7cc4076-9863-5c75-93b3-7604724f7e18', NULL,
     'Leadership Workshop Next Week',
     'Our in-person Leadership Workshop is scheduled for next Tuesday in Conference Room A. Please come prepared with your leadership challenges to discuss.',
     true, true, 1, NOW() - INTERVAL '5 days'),
    ('0c75a848-a15b-592d-852d-9b5fe54295be', '1822352d-bf67-52fc-8ab0-99b3c11a4f59', NULL,
     'Security Training Deadline Approaching',
     'Please ensure you complete all security training modules by the end of this month. This is a mandatory compliance requirement.',
     true, true, 2, NOW() - INTERVAL '20 days'),
    ('096d6dba-8c2d-516e-9c17-3ec0d7a55dc0', NULL, 'c0000001-0000-0000-0000-000000000001',
     'New TypeScript 5.4 Features Added',
     'I''ve added a bonus section covering the new TypeScript 5.4 features. Check it out in the Generics module!',
     false, true, 0, NOW() - INTERVAL '3 days')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- ACTIVITY FEED
-- ============================================================================

INSERT INTO activity_feed (user_id, activity_type, entity_type, entity_id, entity_name, course_id, cohort_id, metadata, created_at)
VALUES 
    -- Recent activity
    ('5dabd042-9f70-593f-ba47-d8ed05d6acff', 'lesson_completed', 'lesson', 'bb855e04-6460-5e2a-aab5-5bd8762db689',
     'Optional and Readonly Properties', 'c0000001-0000-0000-0000-000000000001', 'c20626d3-4ba4-5499-8684-2501fbc7a304',
     '{"module": "Interfaces & Type Aliases"}', NOW() - INTERVAL '1 day'),
    ('4418d54e-2c5b-5fe9-814d-98d3ab922571', 'lesson_started', 'lesson', 'e0e2802d-8556-5dce-a57d-379a97af47ea',
     'Component Composition', 'c0000001-0000-0000-0000-000000000002', 'c20626d3-4ba4-5499-8684-2501fbc7a304',
     '{}', NOW() - INTERVAL '1 day'),
    ('52a97a28-49c8-522a-b409-0bf70eae25a8', 'lesson_completed', 'lesson', '1114e92e-8f5e-5b3b-99aa-b9ee4fcd333b',
     'Leadership Styles', 'c0000001-0000-0000-0000-000000000005', 'b7cc4076-9863-5c75-93b3-7604724f7e18',
     '{}', NOW() - INTERVAL '1 day'),
    ('2c8a2c3f-0d6f-5021-8087-7a705e61f538', 'module_completed', 'module', '34f4177c-91e8-50c6-b67e-4bccb1d72704',
     'Excel Charts & Visualization', 'c0000001-0000-0000-0000-000000000010', NULL,
     '{}', NOW() - INTERVAL '2 days'),
    ('4418d54e-2c5b-5fe9-814d-98d3ab922571', 'course_completed', 'course', 'c0000001-0000-0000-0000-000000000001',
     'Introduction to TypeScript', 'c0000001-0000-0000-0000-000000000001', 'c20626d3-4ba4-5499-8684-2501fbc7a304',
     '{"score": 98.0}', NOW() - INTERVAL '25 days'),
    ('4418d54e-2c5b-5fe9-814d-98d3ab922571', 'certificate_earned', 'certificate', '83062252-7231-5bab-9757-b75b46401fc3',
     'Introduction to TypeScript', 'c0000001-0000-0000-0000-000000000001', 'c20626d3-4ba4-5499-8684-2501fbc7a304',
     '{"certificate_number": "CERT-20240128-U1V2W3X4"}', NOW() - INTERVAL '25 days'),
    ('3fdb0ad0-2272-5334-a3be-e8b78f98d273', 'lesson_started', 'lesson', NULL,
     'Risk Assessment Fundamentals', 'c0000001-0000-0000-0000-000000000009', NULL,
     '{}', NOW() - INTERVAL '2 days'),
    ('beb6ff27-d172-5c06-814c-522800cbe594', 'lesson_completed', 'lesson', '6f66e4ee-9fc8-5f4c-8f3a-74d5d85a3a6c',
     'Security Terminology', 'c0000001-0000-0000-0000-000000000007', '1822352d-bf67-52fc-8ab0-99b3c11a4f59',
     '{}', NOW() - INTERVAL '3 days'),
    ('c03d50b3-fdc5-52a9-bdba-95d28c5a2c85', 'enrollment_created', 'enrollment', 'e0000001-0000-0000-0000-000000000020',
     'Effective Communication', 'c0000001-0000-0000-0000-000000000006', '7a05fd24-d4d3-5440-9d0e-dec48e472306',
     '{}', NOW() - INTERVAL '22 days'),
    ('526be842-0932-527f-89f4-5f11513d64ec', 'lesson_started', 'lesson', 'f2529443-cea9-5789-a2d1-301b78e23f90',
     'The Leadership Journey', 'c0000001-0000-0000-0000-000000000005', 'b7cc4076-9863-5c75-93b3-7604724f7e18',
     '{}', NOW() - INTERVAL '4 days')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- REPORT DEFINITIONS
-- ============================================================================

INSERT INTO report_definitions (id, name, description, report_type, query_config, filters, is_scheduled, schedule_cron, created_by)
VALUES 
    ('6853e884-07f4-5550-a642-feee4329ed7f', 'Weekly Progress Report',
     'Summary of learner progress across all active cohorts', 'cohort_summary',
     '{"include_metrics": ["completions", "progress", "overdue"]}',
     '{"status": ["in_progress", "overdue"]}',
     true, '0 8 * * 1', 'a0000001-0000-0000-0000-000000000001'),
    ('734fd816-6151-5049-8613-7f3c1cb50b23', 'Monthly Certificate Report',
     'All certificates issued in the past month', 'certificate_report',
     '{"date_range": "last_30_days"}',
     '{"status": "issued"}',
     true, '0 9 1 * *', 'a0000001-0000-0000-0000-000000000001'),
    ('0fb000ca-1a99-5a8b-9df9-b9ef9ef52130', 'Course Analytics Dashboard',
     'Detailed analytics for all published courses', 'course_analytics',
     '{"metrics": ["enrollments", "completions", "avg_score", "time_to_complete"]}',
     '{"is_published": true}',
     false, NULL, 'a0000001-0000-0000-0000-000000000002')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- AUDIT LOG (Sample entries)
-- ============================================================================

INSERT INTO audit_log (user_id, action, entity_type, entity_id, old_values, new_values, ip_address, created_at)
VALUES 
    ('a0000001-0000-0000-0000-000000000001', 'CREATE', 'cohort', 'c20626d3-4ba4-5499-8684-2501fbc7a304',
     NULL, '{"name": "Q1 2024 Engineering Onboarding"}', '192.168.1.100', NOW() - INTERVAL '60 days'),
    ('a0000001-0000-0000-0000-000000000001', 'UPDATE', 'user', '5dabd042-9f70-593f-ba47-d8ed05d6acff',
     '{"role": "learner"}', '{"role": "learner", "department": "Engineering"}', '192.168.1.100', NOW() - INTERVAL '55 days'),
    ('096d6dba-8c2d-516e-9c17-3ec0d7a55dc0', 'CREATE', 'enrollment', 'e0000001-0000-0000-0000-000000000001',
     NULL, '{"user_id": "l0000001-0000-0000-0000-000000000001", "course_id": "c0000001-0000-0000-0000-000000000001"}',
     '192.168.1.101', NOW() - INTERVAL '50 days'),
    ('a0000001-0000-0000-0000-000000000002', 'UPDATE', 'course', 'c0000001-0000-0000-0000-000000000001',
     '{"is_featured": false}', '{"is_featured": true}', '192.168.1.102', NOW() - INTERVAL '45 days'),
    ('a0000001-0000-0000-0000-000000000001', 'CREATE', 'certificate', '4dfe3d9e-a2a6-5907-9eea-d739bfcfb96e',
     NULL, '{"user_id": "l0000001-0000-0000-0000-000000000001", "certificate_number": "CERT-20240115-A1B2C3D4"}',
     '192.168.1.100', NOW() - INTERVAL '55 days')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- STRAPI SYNC LOG (Sample entries)
-- ============================================================================

INSERT INTO strapi_sync_log (entity_type, strapi_id, local_id, sync_action, sync_status, synced_at)
VALUES 
    ('course', 1001, 'c0000001-0000-0000-0000-000000000001', 'CREATE', 'success', NOW() - INTERVAL '90 days'),
    ('course', 1002, 'c0000001-0000-0000-0000-000000000002', 'CREATE', 'success', NOW() - INTERVAL '85 days'),
    ('module', 2001, '114c2ed0-92c5-5c21-9c50-a1c482c34cf9', 'CREATE', 'success', NOW() - INTERVAL '90 days'),
    ('lesson', 3001, 'e0d51cb4-ad35-5ce9-8d85-0dc5a6a96989', 'CREATE', 'success', NOW() - INTERVAL '90 days'),
    ('course', 1001, 'c0000001-0000-0000-0000-000000000001', 'UPDATE', 'success', NOW() - INTERVAL '30 days')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- HELP CENTER FAQs
-- ============================================================================
INSERT INTO cms_faqs (question, answer, status, published_at, created_at, updated_at)
VALUES
    ('How do I enroll in a course or learning path?',
     'Navigate to the Catalog from the sidebar, find a course or learning path you''re interested in, and click the "Enroll" or "Subscribe" button. You''ll have immediate access to start learning.',
     'published', NOW(), NOW(), NOW()),
    ('Can I download course materials for offline use?',
     'Yes. Most units include downloadable resources such as PDFs and reference guides. Look for the download icon within each unit''s Resources section.',
     'published', NOW(), NOW(), NOW()),
    ('How do I earn a certificate?',
     'Complete all required modules and units in a course, then pass the final assessment with the minimum passing score. Your certificate will appear in the Certificates section of your dashboard.',
     'published', NOW(), NOW(), NOW()),
    ('What browsers are supported?',
     'LearnHub works best on the latest versions of Google Chrome, Mozilla Firefox, Microsoft Edge, and Apple Safari. We recommend keeping your browser updated for the best experience.',
     'published', NOW(), NOW(), NOW()),
    ('How do I track my learning progress?',
     'Your Dashboard shows all enrolled courses with progress bars, completion stats, streaks, and badges. You can also view detailed analytics in the My Learning section.',
     'published', NOW(), NOW(), NOW()),
    ('Can I retake an assessment?',
     'Yes, most assessments allow multiple attempts. The number of allowed attempts is shown on the assessment page before you begin. Your best score is recorded.',
     'published', NOW(), NOW(), NOW()),
    ('How do I change my learning preferences?',
     'Click the "Edit Learning Preferences" button on your Dashboard to re-open the onboarding questionnaire. You can update your role, goals, learning style, and weekly time commitment at any time.',
     'published', NOW(), NOW(), NOW()),
    ('Who do I contact for technical support?',
     'Use the Help section in the learner portal for FAQs and guides. For further assistance, reach out to your organization''s LMS administrator or email support@learnhub.com.',
     'published', NOW(), NOW(), NOW())
ON CONFLICT DO NOTHING;

-- ============================================================================
-- VERIFICATION
-- ============================================================================

DO $$
DECLARE
    user_count INTEGER;
    course_count INTEGER;
    enrollment_count INTEGER;
    cohort_count INTEGER;
    certificate_count INTEGER;
    notification_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO user_count FROM users;
    SELECT COUNT(*) INTO course_count FROM courses;
    SELECT COUNT(*) INTO enrollment_count FROM enrollments;
    SELECT COUNT(*) INTO cohort_count FROM cohorts;
    SELECT COUNT(*) INTO certificate_count FROM certificates;
    SELECT COUNT(*) INTO notification_count FROM notifications;

    RAISE NOTICE '============================================';
    RAISE NOTICE 'Master Seed Data Verification';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'Users: %', user_count;
    RAISE NOTICE 'Courses: %', course_count;
    RAISE NOTICE 'Cohorts: %', cohort_count;
    RAISE NOTICE 'Enrollments: %', enrollment_count;
    RAISE NOTICE 'Certificates: %', certificate_count;
    RAISE NOTICE 'Notifications: %', notification_count;
    RAISE NOTICE '============================================';
END $$;