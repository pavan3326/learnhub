-- ============================================================================
-- LearnHub LMS - Master Seed Data
-- ============================================================================
-- Run this AFTER schema.sql and schema_additions.sql
-- Provides comprehensive test data for all LMS functionality
-- ============================================================================

-- Clear existing data (optional - uncomment if needed)
-- TRUNCATE users, courses, modules, lessons, cohorts, enrollments CASCADE;

-- ============================================================================
-- USERS
-- ============================================================================
-- Password hash is bcrypt for 'demo123'

-- Admin Users
INSERT INTO users (id, username, email, password_hash, name, role, department, job_title, avatar_url, is_active, email_verified, created_at)
VALUES 
    ('a0000001-0000-0000-0000-000000000001', 'demo_admin', 'admin@learnhub.com', 
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R', 
     'Alex Administrator', 'admin', 'IT', 'System Administrator', NULL, true, true, NOW() - INTERVAL '180 days'),
    ('a0000001-0000-0000-0000-000000000002', 'sarah_admin', 'sarah.admin@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Sarah Chen', 'admin', 'HR', 'HR Director', NULL, true, true, NOW() - INTERVAL '150 days')
ON CONFLICT (username) DO NOTHING;

-- Instructor Users
INSERT INTO users (id, username, email, password_hash, name, role, department, job_title, avatar_url, is_active, email_verified, created_at)
VALUES 
    ('i0000001-0000-0000-0000-000000000001', 'demo_instructor', 'instructor@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Dr. James Wilson', 'instructor', 'Training', 'Senior Technical Trainer', NULL, true, true, NOW() - INTERVAL '120 days'),
    ('i0000001-0000-0000-0000-000000000002', 'maria_trainer', 'maria.trainer@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Maria Garcia', 'instructor', 'Training', 'Leadership Coach', NULL, true, true, NOW() - INTERVAL '100 days'),
    ('i0000001-0000-0000-0000-000000000003', 'robert_tech', 'robert.tech@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Robert Kim', 'instructor', 'Engineering', 'Principal Engineer', NULL, true, true, NOW() - INTERVAL '90 days'),
    ('i0000001-0000-0000-0000-000000000004', 'lisa_security', 'lisa.security@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Lisa Thompson', 'instructor', 'Security', 'Security Specialist', NULL, true, true, NOW() - INTERVAL '85 days')
ON CONFLICT (username) DO NOTHING;

-- Learner Users
INSERT INTO users (id, username, email, password_hash, name, role, department, job_title, avatar_url, is_active, email_verified, created_at)
VALUES 
    ('l0000001-0000-0000-0000-000000000001', 'demo_learner', 'learner@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Larry Patterson', 'learner', 'Engineering', 'Software Developer', NULL, true, true, NOW() - INTERVAL '60 days'),
    ('l0000001-0000-0000-0000-000000000002', 'emma_wilson', 'emma.wilson@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Emma Wilson', 'learner', 'Marketing', 'Marketing Manager', NULL, true, true, NOW() - INTERVAL '55 days'),
    ('l0000001-0000-0000-0000-000000000003', 'michael_brown', 'michael.brown@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Michael Brown', 'learner', 'Sales', 'Sales Representative', NULL, true, true, NOW() - INTERVAL '50 days'),
    ('l0000001-0000-0000-0000-000000000004', 'jessica_davis', 'jessica.davis@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Jessica Davis', 'learner', 'HR', 'HR Specialist', NULL, true, true, NOW() - INTERVAL '45 days'),
    ('l0000001-0000-0000-0000-000000000005', 'david_chen', 'david.chen@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'David Chen', 'learner', 'Engineering', 'Senior Engineer', NULL, true, true, NOW() - INTERVAL '40 days'),
    ('l0000001-0000-0000-0000-000000000006', 'amanda_taylor', 'amanda.taylor@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Amanda Taylor', 'learner', 'Finance', 'Financial Analyst', NULL, true, true, NOW() - INTERVAL '35 days'),
    ('l0000001-0000-0000-0000-000000000007', 'chris_johnson', 'chris.johnson@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Chris Johnson', 'learner', 'Operations', 'Operations Manager', NULL, true, true, NOW() - INTERVAL '30 days'),
    ('l0000001-0000-0000-0000-000000000008', 'nicole_martinez', 'nicole.martinez@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Nicole Martinez', 'learner', 'Customer Success', 'Customer Success Manager', NULL, true, true, NOW() - INTERVAL '25 days'),
    ('l0000001-0000-0000-0000-000000000009', 'ryan_anderson', 'ryan.anderson@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Ryan Anderson', 'learner', 'Engineering', 'DevOps Engineer', NULL, true, true, NOW() - INTERVAL '20 days'),
    ('l0000001-0000-0000-0000-000000000010', 'stephanie_lee', 'stephanie.lee@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Stephanie Lee', 'learner', 'Design', 'UX Designer', NULL, true, true, NOW() - INTERVAL '15 days'),
    ('l0000001-0000-0000-0000-000000000011', 'kevin_white', 'kevin.white@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Kevin White', 'learner', 'Legal', 'Legal Counsel', NULL, true, true, NOW() - INTERVAL '10 days'),
    ('l0000001-0000-0000-0000-000000000012', 'jennifer_harris', 'jennifer.harris@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Jennifer Harris', 'learner', 'Product', 'Product Manager', NULL, true, true, NOW() - INTERVAL '5 days'),
    -- Inactive user for testing
    ('l0000001-0000-0000-0000-000000000013', 'inactive_user', 'inactive@learnhub.com',
     '$2b$10$rQZ8K.YmHvGfP8G9H6JJXuO5JjZ9Z8V5Y8J6W4K3L2M1N0O9P8Q7R',
     'Inactive User', 'learner', 'Former', 'Former Employee', NULL, false, true, NOW() - INTERVAL '200 days')
ON CONFLICT (username) DO NOTHING;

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
     'i0000001-0000-0000-0000-000000000001',
     ARRAY['typescript', 'javascript', 'programming', 'web development'],
     ARRAY['Understand TypeScript type system', 'Create interfaces and type aliases', 'Use generics effectively', 'Configure TypeScript projects'],
     'JavaScript developers looking to adopt TypeScript', 3.0,
     NOW() - INTERVAL '90 days'),
     
    ('c0000001-0000-0000-0000-000000000002', 1002,
     'React Fundamentals',
     'Build modern web applications with React. Learn components, hooks, state management, and best practices for creating scalable React applications.',
     'Development', NULL, 240, 'Beginner', 'self_paced', true, true,
     'i0000001-0000-0000-0000-000000000001',
     ARRAY['react', 'javascript', 'frontend', 'web development'],
     ARRAY['Build React components', 'Manage state with hooks', 'Handle side effects', 'Implement routing'],
     'Frontend developers new to React', 4.0,
     NOW() - INTERVAL '85 days'),
     
    ('c0000001-0000-0000-0000-000000000003', 1003,
     'Advanced Node.js',
     'Master advanced Node.js concepts including streams, clusters, performance optimization, and building scalable backend services.',
     'Development', NULL, 300, 'Advanced', 'instructor_led', true, false,
     'i0000001-0000-0000-0000-000000000003',
     ARRAY['nodejs', 'backend', 'javascript', 'api'],
     ARRAY['Implement streaming data', 'Build clustered applications', 'Optimize performance', 'Design scalable APIs'],
     'Experienced Node.js developers', 5.0,
     NOW() - INTERVAL '80 days'),
     
    ('c0000001-0000-0000-0000-000000000004', 1004,
     'Python for Data Science',
     'Learn Python programming with a focus on data analysis, visualization, and machine learning fundamentals using pandas, numpy, and scikit-learn.',
     'Data Science', NULL, 360, 'Intermediate', 'self_paced', true, true,
     'i0000001-0000-0000-0000-000000000003',
     ARRAY['python', 'data science', 'machine learning', 'analytics'],
     ARRAY['Analyze data with pandas', 'Create visualizations', 'Build ML models', 'Clean and prepare data'],
     'Analysts and developers interested in data science', 6.0,
     NOW() - INTERVAL '75 days'),

    -- Leadership & Soft Skills
    ('c0000001-0000-0000-0000-000000000005', 1005,
     'Leadership Fundamentals',
     'Develop essential leadership skills for managing teams, driving results, and creating a positive work environment. Includes practical exercises and case studies.',
     'Soft Skills', NULL, 180, 'Intermediate', 'cohort_based', true, true,
     'i0000001-0000-0000-0000-000000000002',
     ARRAY['leadership', 'management', 'soft skills', 'team building'],
     ARRAY['Lead effective teams', 'Communicate with impact', 'Drive accountability', 'Develop others'],
     'New and aspiring managers', 3.0,
     NOW() - INTERVAL '70 days'),
     
    ('c0000001-0000-0000-0000-000000000006', 1006,
     'Effective Communication',
     'Master the art of professional communication including presentations, written communication, and difficult conversations.',
     'Soft Skills', NULL, 120, 'Beginner', 'self_paced', true, false,
     'i0000001-0000-0000-0000-000000000002',
     ARRAY['communication', 'soft skills', 'presentations', 'writing'],
     ARRAY['Deliver impactful presentations', 'Write clear emails', 'Handle difficult conversations', 'Listen actively'],
     'All employees', 2.0,
     NOW() - INTERVAL '65 days'),

    -- Security & Compliance
    ('c0000001-0000-0000-0000-000000000007', 1007,
     'Cybersecurity Essentials',
     'Understand cybersecurity fundamentals, common threats, and best practices for protecting systems and data in the modern workplace.',
     'Security', NULL, 150, 'Beginner', 'self_paced', true, true,
     'i0000001-0000-0000-0000-000000000004',
     ARRAY['security', 'cybersecurity', 'compliance', 'data protection'],
     ARRAY['Identify security threats', 'Implement security best practices', 'Protect sensitive data', 'Respond to incidents'],
     'All employees handling sensitive data', 2.5,
     NOW() - INTERVAL '60 days'),
     
    ('c0000001-0000-0000-0000-000000000008', 1008,
     'Data Privacy & GDPR Compliance',
     'Learn about data privacy regulations including GDPR, CCPA, and organizational compliance requirements.',
     'Compliance', NULL, 90, 'Beginner', 'self_paced', true, false,
     'i0000001-0000-0000-0000-000000000004',
     ARRAY['gdpr', 'privacy', 'compliance', 'data protection'],
     ARRAY['Understand GDPR requirements', 'Handle personal data correctly', 'Respond to data requests', 'Maintain compliance'],
     'All employees', 1.5,
     NOW() - INTERVAL '55 days'),

    -- Business Skills
    ('c0000001-0000-0000-0000-000000000009', 1009,
     'Project Management Basics',
     'Learn fundamental project management concepts, methodologies (Agile, Waterfall), and tools for delivering successful projects.',
     'Business', NULL, 180, 'Beginner', 'self_paced', true, false,
     'i0000001-0000-0000-0000-000000000002',
     ARRAY['project management', 'agile', 'scrum', 'business'],
     ARRAY['Plan projects effectively', 'Manage stakeholders', 'Track progress', 'Mitigate risks'],
     'Team leads and project coordinators', 3.0,
     NOW() - INTERVAL '50 days'),
     
    ('c0000001-0000-0000-0000-000000000010', 1010,
     'Business Analytics with Excel',
     'Master advanced Excel techniques for business analysis including pivot tables, formulas, charts, and data modeling.',
     'Business', NULL, 150, 'Intermediate', 'self_paced', true, false,
     'i0000001-0000-0000-0000-000000000003',
     ARRAY['excel', 'analytics', 'business intelligence', 'data analysis'],
     ARRAY['Create advanced formulas', 'Build pivot tables', 'Design dashboards', 'Analyze business data'],
     'Business analysts and finance professionals', 2.5,
     NOW() - INTERVAL '45 days'),

    -- Unpublished course for testing
    ('c0000001-0000-0000-0000-000000000011', 1011,
     'Advanced Machine Learning (Coming Soon)',
     'Deep dive into advanced machine learning algorithms, neural networks, and AI applications.',
     'Data Science', NULL, 480, 'Advanced', 'instructor_led', false, false,
     'i0000001-0000-0000-0000-000000000003',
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
    ('m0000001-0000-0000-0000-000000000001', 2001, 'c0000001-0000-0000-0000-000000000001',
     'Getting Started', 'Introduction to TypeScript and environment setup', 1, 30),
    ('m0000001-0000-0000-0000-000000000002', 2002, 'c0000001-0000-0000-0000-000000000001',
     'Basic Types', 'Understanding primitive and built-in types', 2, 45),
    ('m0000001-0000-0000-0000-000000000003', 2003, 'c0000001-0000-0000-0000-000000000001',
     'Interfaces & Type Aliases', 'Defining custom types and contracts', 3, 50),
    ('m0000001-0000-0000-0000-000000000004', 2004, 'c0000001-0000-0000-0000-000000000001',
     'Generics', 'Creating reusable type-safe components', 4, 55)
ON CONFLICT DO NOTHING;

-- React Course Modules
INSERT INTO modules (id, strapi_id, course_id, title, description, order_index, duration_minutes)
VALUES 
    ('m0000001-0000-0000-0000-000000000011', 2011, 'c0000001-0000-0000-0000-000000000002',
     'React Basics', 'Components, JSX, and the Virtual DOM', 1, 60),
    ('m0000001-0000-0000-0000-000000000012', 2012, 'c0000001-0000-0000-0000-000000000002',
     'State & Props', 'Managing data flow in React', 2, 55),
    ('m0000001-0000-0000-0000-000000000013', 2013, 'c0000001-0000-0000-0000-000000000002',
     'Hooks Deep Dive', 'useState, useEffect, and custom hooks', 3, 65),
    ('m0000001-0000-0000-0000-000000000014', 2014, 'c0000001-0000-0000-0000-000000000002',
     'Routing & Navigation', 'Client-side routing with React Router', 4, 60)
ON CONFLICT DO NOTHING;

-- Leadership Course Modules
INSERT INTO modules (id, strapi_id, course_id, title, description, order_index, duration_minutes)
VALUES 
    ('m0000001-0000-0000-0000-000000000021', 2021, 'c0000001-0000-0000-0000-000000000005',
     'Leadership Mindset', 'Developing a leadership identity', 1, 45),
    ('m0000001-0000-0000-0000-000000000022', 2022, 'c0000001-0000-0000-0000-000000000005',
     'Team Dynamics', 'Building and managing effective teams', 2, 50),
    ('m0000001-0000-0000-0000-000000000023', 2023, 'c0000001-0000-0000-0000-000000000005',
     'Communication for Leaders', 'Communicating with impact and clarity', 3, 45),
    ('m0000001-0000-0000-0000-000000000024', 2024, 'c0000001-0000-0000-0000-000000000005',
     'Driving Performance', 'Goal setting, feedback, and accountability', 4, 40)
ON CONFLICT DO NOTHING;

-- Cybersecurity Course Modules
INSERT INTO modules (id, strapi_id, course_id, title, description, order_index, duration_minutes)
VALUES 
    ('m0000001-0000-0000-0000-000000000031', 2031, 'c0000001-0000-0000-0000-000000000007',
     'Security Fundamentals', 'Core concepts and terminology', 1, 35),
    ('m0000001-0000-0000-0000-000000000032', 2032, 'c0000001-0000-0000-0000-000000000007',
     'Common Threats', 'Phishing, malware, and social engineering', 2, 40),
    ('m0000001-0000-0000-0000-000000000033', 2033, 'c0000001-0000-0000-0000-000000000007',
     'Best Practices', 'Password management and secure behavior', 3, 40),
    ('m0000001-0000-0000-0000-000000000034', 2034, 'c0000001-0000-0000-0000-000000000007',
     'Incident Response', 'What to do when security fails', 4, 35)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- LESSONS
-- ============================================================================

-- TypeScript Module 1 Lessons
INSERT INTO lessons (id, strapi_id, module_id, title, description, content_type, order_index, duration_minutes, is_mandatory, video_url, resources)
VALUES 
    ('ls000001-0000-0000-0000-000000000001', 3001, 'm0000001-0000-0000-0000-000000000001',
     'What is TypeScript?', 'Overview of TypeScript and its benefits', 'video', 1, 8, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000002', 3002, 'm0000001-0000-0000-0000-000000000001',
     'Setting Up Your Environment', 'Installing Node.js and TypeScript', 'video', 2, 10, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000003', 3003, 'm0000001-0000-0000-0000-000000000001',
     'Your First TypeScript File', 'Creating and compiling TypeScript', 'interactive', 3, 12, true, NULL, '[]')
ON CONFLICT DO NOTHING;

-- TypeScript Module 2 Lessons
INSERT INTO lessons (id, strapi_id, module_id, title, description, content_type, order_index, duration_minutes, is_mandatory, video_url, resources)
VALUES 
    ('ls000001-0000-0000-0000-000000000004', 3004, 'm0000001-0000-0000-0000-000000000002',
     'Primitive Types', 'String, number, boolean, and more', 'video', 1, 12, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000005', 3005, 'm0000001-0000-0000-0000-000000000002',
     'Arrays and Tuples', 'Working with collections', 'video', 2, 10, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000006', 3006, 'm0000001-0000-0000-0000-000000000002',
     'Type Inference', 'How TypeScript infers types', 'article', 3, 8, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000007', 3007, 'm0000001-0000-0000-0000-000000000002',
     'Knowledge Check: Basic Types', 'Test your understanding', 'quiz', 4, 15, true, NULL, '[]')
ON CONFLICT DO NOTHING;

-- TypeScript Module 3 Lessons
INSERT INTO lessons (id, strapi_id, module_id, title, description, content_type, order_index, duration_minutes, is_mandatory, video_url, resources)
VALUES 
    ('ls000001-0000-0000-0000-000000000008', 3008, 'm0000001-0000-0000-0000-000000000003',
     'Defining Interfaces', 'Creating type contracts', 'video', 1, 15, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000009', 3009, 'm0000001-0000-0000-0000-000000000003',
     'Type Aliases vs Interfaces', 'When to use each', 'video', 2, 12, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000010', 3010, 'm0000001-0000-0000-0000-000000000003',
     'Optional and Readonly Properties', 'Flexible type definitions', 'video', 3, 10, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000011', 3011, 'm0000001-0000-0000-0000-000000000003',
     'Hands-on: Building Type Definitions', 'Practice exercise', 'interactive', 4, 13, true, NULL, '[]')
ON CONFLICT DO NOTHING;

-- TypeScript Module 4 Lessons
INSERT INTO lessons (id, strapi_id, module_id, title, description, content_type, order_index, duration_minutes, is_mandatory, video_url, resources)
VALUES 
    ('ls000001-0000-0000-0000-000000000012', 3012, 'm0000001-0000-0000-0000-000000000004',
     'Introduction to Generics', 'Why generics matter', 'video', 1, 15, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000013', 3013, 'm0000001-0000-0000-0000-000000000004',
     'Generic Functions', 'Type-safe reusable functions', 'video', 2, 15, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000014', 3014, 'm0000001-0000-0000-0000-000000000004',
     'Generic Classes and Interfaces', 'Building reusable components', 'video', 3, 12, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000015', 3015, 'm0000001-0000-0000-0000-000000000004',
     'Final Project: TypeScript Application', 'Build a complete app', 'interactive', 4, 13, true, NULL, '[]')
ON CONFLICT DO NOTHING;

-- React Module 1 Lessons
INSERT INTO lessons (id, strapi_id, module_id, title, description, content_type, order_index, duration_minutes, is_mandatory, video_url, resources)
VALUES 
    ('ls000001-0000-0000-0000-000000000021', 3021, 'm0000001-0000-0000-0000-000000000011',
     'Introduction to React', 'What React is and why use it', 'video', 1, 12, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000022', 3022, 'm0000001-0000-0000-0000-000000000011',
     'JSX Fundamentals', 'Writing HTML-like syntax in JavaScript', 'video', 2, 15, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000023', 3023, 'm0000001-0000-0000-0000-000000000011',
     'Creating Your First Component', 'Building functional components', 'interactive', 3, 18, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000024', 3024, 'm0000001-0000-0000-0000-000000000011',
     'Component Composition', 'Building complex UIs from simple parts', 'video', 4, 15, true, NULL, '[]')
ON CONFLICT DO NOTHING;

-- Leadership Module 1 Lessons
INSERT INTO lessons (id, strapi_id, module_id, title, description, content_type, order_index, duration_minutes, is_mandatory, video_url, resources)
VALUES 
    ('ls000001-0000-0000-0000-000000000041', 3041, 'm0000001-0000-0000-0000-000000000021',
     'The Leadership Journey', 'From individual contributor to leader', 'video', 1, 12, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000042', 3042, 'm0000001-0000-0000-0000-000000000021',
     'Leadership Styles', 'Finding your authentic style', 'video', 2, 15, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000043', 3043, 'm0000001-0000-0000-0000-000000000021',
     'Case Study: Leadership in Action', 'Real-world scenarios', 'interactive', 3, 18, true, NULL, '[]')
ON CONFLICT DO NOTHING;

-- Cybersecurity Module 1 Lessons
INSERT INTO lessons (id, strapi_id, module_id, title, description, content_type, order_index, duration_minutes, is_mandatory, video_url, resources)
VALUES 
    ('ls000001-0000-0000-0000-000000000051', 3051, 'm0000001-0000-0000-0000-000000000031',
     'Why Security Matters', 'The impact of security breaches', 'video', 1, 10, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000052', 3052, 'm0000001-0000-0000-0000-000000000031',
     'Security Terminology', 'Key concepts and definitions', 'article', 2, 12, true, NULL, '[]'),
    ('ls000001-0000-0000-0000-000000000053', 3053, 'm0000001-0000-0000-0000-000000000031',
     'The Security Mindset', 'Thinking like a defender', 'video', 3, 13, true, NULL, '[]')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- COHORTS
-- ============================================================================

INSERT INTO cohorts (id, name, description, start_date, end_date, max_capacity, is_active, timezone, meeting_link, welcome_message, created_by, created_at)
VALUES 
    ('ch000001-0000-0000-0000-000000000001', 
     'Q1 2024 Engineering Onboarding',
     'New hire technical onboarding for engineering team members joining in Q1 2024',
     '2024-01-15', '2024-03-31', 20, true, 'America/New_York', 
     'https://meet.example.com/eng-onboarding',
     'Welcome to the Engineering team! This cohort will help you get up to speed with our tech stack.',
     'a0000001-0000-0000-0000-000000000001',
     NOW() - INTERVAL '60 days'),
     
    ('ch000001-0000-0000-0000-000000000002',
     'Leadership Development Program 2024',
     'Intensive leadership training for newly promoted managers and team leads',
     '2024-02-01', '2024-05-31', 15, true, 'America/Chicago',
     'https://meet.example.com/leadership-2024',
     'Congratulations on your promotion! This program will equip you with essential leadership skills.',
     'a0000001-0000-0000-0000-000000000002',
     NOW() - INTERVAL '45 days'),
     
    ('ch000001-0000-0000-0000-000000000003',
     'Security Awareness Training - All Staff',
     'Mandatory security training for all employees',
     '2024-01-01', '2024-02-28', 100, true, 'UTC',
     NULL,
     'This mandatory training will help protect our company and customer data.',
     'a0000001-0000-0000-0000-000000000001',
     NOW() - INTERVAL '75 days'),
     
    ('ch000001-0000-0000-0000-000000000004',
     'Sales Team Product Training',
     'Product knowledge and technical sales skills for the sales team',
     '2024-02-15', '2024-03-15', 25, true, 'America/Los_Angeles',
     'https://meet.example.com/sales-training',
     'Get ready to become product experts! This training will help you close more deals.',
     'a0000001-0000-0000-0000-000000000002',
     NOW() - INTERVAL '30 days'),
     
    -- Completed cohort
    ('ch000001-0000-0000-0000-000000000005',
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
    ('ch000001-0000-0000-0000-000000000001', 'i0000001-0000-0000-0000-000000000001', true),
    ('ch000001-0000-0000-0000-000000000001', 'i0000001-0000-0000-0000-000000000003', false),
    ('ch000001-0000-0000-0000-000000000002', 'i0000001-0000-0000-0000-000000000002', true),
    ('ch000001-0000-0000-0000-000000000003', 'i0000001-0000-0000-0000-000000000004', true),
    ('ch000001-0000-0000-0000-000000000004', 'i0000001-0000-0000-0000-000000000001', true),
    ('ch000001-0000-0000-0000-000000000004', 'i0000001-0000-0000-0000-000000000002', false),
    ('ch000001-0000-0000-0000-000000000005', 'i0000001-0000-0000-0000-000000000001', true)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- COHORT MEMBERS
-- ============================================================================

INSERT INTO cohort_members (cohort_id, user_id, joined_at)
VALUES 
    -- Engineering Onboarding
    ('ch000001-0000-0000-0000-000000000001', 'l0000001-0000-0000-0000-000000000001', NOW() - INTERVAL '55 days'),
    ('ch000001-0000-0000-0000-000000000001', 'l0000001-0000-0000-0000-000000000005', NOW() - INTERVAL '55 days'),
    ('ch000001-0000-0000-0000-000000000001', 'l0000001-0000-0000-0000-000000000009', NOW() - INTERVAL '50 days'),
    ('ch000001-0000-0000-0000-000000000001', 'l0000001-0000-0000-0000-000000000010', NOW() - INTERVAL '45 days'),
    
    -- Leadership Program
    ('ch000001-0000-0000-0000-000000000002', 'l0000001-0000-0000-0000-000000000004', NOW() - INTERVAL '40 days'),
    ('ch000001-0000-0000-0000-000000000002', 'l0000001-0000-0000-0000-000000000007', NOW() - INTERVAL '40 days'),
    ('ch000001-0000-0000-0000-000000000002', 'l0000001-0000-0000-0000-000000000012', NOW() - INTERVAL '35 days'),
    
    -- Security Training (most employees)
    ('ch000001-0000-0000-0000-000000000003', 'l0000001-0000-0000-0000-000000000001', NOW() - INTERVAL '70 days'),
    ('ch000001-0000-0000-0000-000000000003', 'l0000001-0000-0000-0000-000000000002', NOW() - INTERVAL '70 days'),
    ('ch000001-0000-0000-0000-000000000003', 'l0000001-0000-0000-0000-000000000003', NOW() - INTERVAL '70 days'),
    ('ch000001-0000-0000-0000-000000000003', 'l0000001-0000-0000-0000-000000000004', NOW() - INTERVAL '70 days'),
    ('ch000001-0000-0000-0000-000000000003', 'l0000001-0000-0000-0000-000000000005', NOW() - INTERVAL '70 days'),
    ('ch000001-0000-0000-0000-000000000003', 'l0000001-0000-0000-0000-000000000006', NOW() - INTERVAL '68 days'),
    ('ch000001-0000-0000-0000-000000000003', 'l0000001-0000-0000-0000-000000000007', NOW() - INTERVAL '68 days'),
    ('ch000001-0000-0000-0000-000000000003', 'l0000001-0000-0000-0000-000000000008', NOW() - INTERVAL '65 days'),
    
    -- Sales Training
    ('ch000001-0000-0000-0000-000000000004', 'l0000001-0000-0000-0000-000000000003', NOW() - INTERVAL '25 days'),
    ('ch000001-0000-0000-0000-000000000004', 'l0000001-0000-0000-0000-000000000008', NOW() - INTERVAL '25 days')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- COHORT COURSES
-- ============================================================================

INSERT INTO cohort_courses (cohort_id, course_id, due_date, is_mandatory)
VALUES 
    -- Engineering Onboarding
    ('ch000001-0000-0000-0000-000000000001', 'c0000001-0000-0000-0000-000000000001', '2024-02-15', true),
    ('ch000001-0000-0000-0000-000000000001', 'c0000001-0000-0000-0000-000000000002', '2024-03-15', true),
    ('ch000001-0000-0000-0000-000000000001', 'c0000001-0000-0000-0000-000000000007', '2024-02-01', true),
    
    -- Leadership Program
    ('ch000001-0000-0000-0000-000000000002', 'c0000001-0000-0000-0000-000000000005', '2024-04-30', true),
    ('ch000001-0000-0000-0000-000000000002', 'c0000001-0000-0000-0000-000000000006', '2024-03-31', true),
    
    -- Security Training
    ('ch000001-0000-0000-0000-000000000003', 'c0000001-0000-0000-0000-000000000007', '2024-02-15', true),
    ('ch000001-0000-0000-0000-000000000003', 'c0000001-0000-0000-0000-000000000008', '2024-02-28', true),
    
    -- Sales Training
    ('ch000001-0000-0000-0000-000000000004', 'c0000001-0000-0000-0000-000000000006', '2024-03-01', true),
    ('ch000001-0000-0000-0000-000000000004', 'c0000001-0000-0000-0000-000000000009', '2024-03-15', false)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- COHORT SCHEDULES
-- ============================================================================

INSERT INTO cohort_schedules (cohort_id, title, description, meeting_url, meeting_platform, timezone, start_time, end_time, is_recurring, location, created_by)
VALUES 
    ('ch000001-0000-0000-0000-000000000001', 'Weekly Check-in', 'Weekly progress review and Q&A session',
     'https://meet.example.com/eng-weekly', 'Google Meet', 'America/New_York',
     NOW() + INTERVAL '2 days', NOW() + INTERVAL '2 days' + INTERVAL '1 hour', true, NULL,
     'i0000001-0000-0000-0000-000000000001'),
    ('ch000001-0000-0000-0000-000000000002', 'Leadership Workshop', 'In-person leadership workshop',
     NULL, NULL, 'America/Chicago',
     NOW() + INTERVAL '7 days', NOW() + INTERVAL '7 days' + INTERVAL '4 hours', false, 'Conference Room A',
     'i0000001-0000-0000-0000-000000000002'),
    ('ch000001-0000-0000-0000-000000000004', 'Product Demo Session', 'Live product demonstration',
     'https://meet.example.com/sales-demo', 'Zoom', 'America/Los_Angeles',
     NOW() + INTERVAL '3 days', NOW() + INTERVAL '3 days' + INTERVAL '2 hours', false, NULL,
     'i0000001-0000-0000-0000-000000000001')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- ENROLLMENTS
-- ============================================================================

INSERT INTO enrollments (id, user_id, course_id, cohort_id, status, progress, enrolled_at, started_at, completed_at, due_date, last_accessed_at, score, grade)
VALUES 
    -- Larry Patterson (demo_learner) - Engineering Onboarding
    ('e0000001-0000-0000-0000-000000000001', 'l0000001-0000-0000-0000-000000000001', 'c0000001-0000-0000-0000-000000000001', 
     'ch000001-0000-0000-0000-000000000001', 'in_progress', 65, 
     NOW() - INTERVAL '50 days', NOW() - INTERVAL '48 days', NULL, NOW() + INTERVAL '15 days', NOW() - INTERVAL '1 day', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000002', 'l0000001-0000-0000-0000-000000000001', 'c0000001-0000-0000-0000-000000000002',
     'ch000001-0000-0000-0000-000000000001', 'not_started', 0,
     NOW() - INTERVAL '50 days', NULL, NULL, NOW() + INTERVAL '45 days', NULL, NULL, NULL),
    ('e0000001-0000-0000-0000-000000000003', 'l0000001-0000-0000-0000-000000000001', 'c0000001-0000-0000-0000-000000000007',
     'ch000001-0000-0000-0000-000000000003', 'completed', 100,
     NOW() - INTERVAL '65 days', NOW() - INTERVAL '64 days', NOW() - INTERVAL '55 days', NOW() - INTERVAL '50 days', NOW() - INTERVAL '55 days', 92.5, 'A'),
     
    -- Emma Wilson - Marketing
    ('e0000001-0000-0000-0000-000000000004', 'l0000001-0000-0000-0000-000000000002', 'c0000001-0000-0000-0000-000000000006',
     NULL, 'completed', 100,
     NOW() - INTERVAL '40 days', NOW() - INTERVAL '38 days', NOW() - INTERVAL '20 days', NULL, NOW() - INTERVAL '20 days', 88.0, 'B+'),
    ('e0000001-0000-0000-0000-000000000005', 'l0000001-0000-0000-0000-000000000002', 'c0000001-0000-0000-0000-000000000007',
     'ch000001-0000-0000-0000-000000000003', 'completed', 100,
     NOW() - INTERVAL '68 days', NOW() - INTERVAL '67 days', NOW() - INTERVAL '50 days', NOW() - INTERVAL '45 days', NOW() - INTERVAL '50 days', 95.0, 'A'),
    ('e0000001-0000-0000-0000-000000000006', 'l0000001-0000-0000-0000-000000000002', 'c0000001-0000-0000-0000-000000000009',
     NULL, 'in_progress', 35,
     NOW() - INTERVAL '15 days', NOW() - INTERVAL '12 days', NULL, NOW() + INTERVAL '30 days', NOW() - INTERVAL '2 days', NULL, NULL),
     
    -- Michael Brown - Sales
    ('e0000001-0000-0000-0000-000000000007', 'l0000001-0000-0000-0000-000000000003', 'c0000001-0000-0000-0000-000000000007',
     'ch000001-0000-0000-0000-000000000003', 'in_progress', 50,
     NOW() - INTERVAL '68 days', NOW() - INTERVAL '60 days', NULL, NOW() - INTERVAL '5 days', NOW() - INTERVAL '3 days', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000008', 'l0000001-0000-0000-0000-000000000003', 'c0000001-0000-0000-0000-000000000006',
     'ch000001-0000-0000-0000-000000000004', 'in_progress', 20,
     NOW() - INTERVAL '20 days', NOW() - INTERVAL '15 days', NULL, NOW() + INTERVAL '10 days', NOW() - INTERVAL '5 days', NULL, NULL),
     
    -- Jessica Davis - HR/Leadership
    ('e0000001-0000-0000-0000-000000000009', 'l0000001-0000-0000-0000-000000000004', 'c0000001-0000-0000-0000-000000000005',
     'ch000001-0000-0000-0000-000000000002', 'in_progress', 45,
     NOW() - INTERVAL '35 days', NOW() - INTERVAL '32 days', NULL, NOW() + INTERVAL '60 days', NOW() - INTERVAL '1 day', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000010', 'l0000001-0000-0000-0000-000000000004', 'c0000001-0000-0000-0000-000000000006',
     'ch000001-0000-0000-0000-000000000002', 'completed', 100,
     NOW() - INTERVAL '35 days', NOW() - INTERVAL '33 days', NOW() - INTERVAL '15 days', NOW() + INTERVAL '30 days', NOW() - INTERVAL '15 days', 90.0, 'A-'),
    ('e0000001-0000-0000-0000-000000000011', 'l0000001-0000-0000-0000-000000000004', 'c0000001-0000-0000-0000-000000000007',
     'ch000001-0000-0000-0000-000000000003', 'completed', 100,
     NOW() - INTERVAL '68 days', NOW() - INTERVAL '66 days', NOW() - INTERVAL '52 days', NOW() - INTERVAL '45 days', NOW() - INTERVAL '52 days', 87.5, 'B+'),
     
    -- David Chen - Senior Engineer
    ('e0000001-0000-0000-0000-000000000012', 'l0000001-0000-0000-0000-000000000005', 'c0000001-0000-0000-0000-000000000001',
     'ch000001-0000-0000-0000-000000000001', 'completed', 100,
     NOW() - INTERVAL '50 days', NOW() - INTERVAL '48 days', NOW() - INTERVAL '25 days', NOW() + INTERVAL '15 days', NOW() - INTERVAL '25 days', 98.0, 'A+'),
    ('e0000001-0000-0000-0000-000000000013', 'l0000001-0000-0000-0000-000000000005', 'c0000001-0000-0000-0000-000000000002',
     'ch000001-0000-0000-0000-000000000001', 'in_progress', 80,
     NOW() - INTERVAL '50 days', NOW() - INTERVAL '25 days', NULL, NOW() + INTERVAL '45 days', NOW() - INTERVAL '1 day', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000014', 'l0000001-0000-0000-0000-000000000005', 'c0000001-0000-0000-0000-000000000003',
     NULL, 'in_progress', 60,
     NOW() - INTERVAL '30 days', NOW() - INTERVAL '28 days', NULL, NOW() + INTERVAL '30 days', NOW() - INTERVAL '2 days', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000015', 'l0000001-0000-0000-0000-000000000005', 'c0000001-0000-0000-0000-000000000007',
     'ch000001-0000-0000-0000-000000000003', 'completed', 100,
     NOW() - INTERVAL '68 days', NOW() - INTERVAL '67 days', NOW() - INTERVAL '58 days', NOW() - INTERVAL '50 days', NOW() - INTERVAL '58 days', 100.0, 'A+'),
     
    -- Amanda Taylor - Finance
    ('e0000001-0000-0000-0000-000000000016', 'l0000001-0000-0000-0000-000000000006', 'c0000001-0000-0000-0000-000000000010',
     NULL, 'in_progress', 70,
     NOW() - INTERVAL '20 days', NOW() - INTERVAL '18 days', NULL, NOW() + INTERVAL '25 days', NOW() - INTERVAL '1 day', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000017', 'l0000001-0000-0000-0000-000000000006', 'c0000001-0000-0000-0000-000000000007',
     'ch000001-0000-0000-0000-000000000003', 'completed', 100,
     NOW() - INTERVAL '65 days', NOW() - INTERVAL '63 days', NOW() - INTERVAL '48 days', NOW() - INTERVAL '45 days', NOW() - INTERVAL '48 days', 82.0, 'B'),
     
    -- Chris Johnson - Operations/Leadership
    ('e0000001-0000-0000-0000-000000000018', 'l0000001-0000-0000-0000-000000000007', 'c0000001-0000-0000-0000-000000000005',
     'ch000001-0000-0000-0000-000000000002', 'in_progress', 30,
     NOW() - INTERVAL '35 days', NOW() - INTERVAL '28 days', NULL, NOW() + INTERVAL '60 days', NOW() - INTERVAL '4 days', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000019', 'l0000001-0000-0000-0000-000000000007', 'c0000001-0000-0000-0000-000000000007',
     'ch000001-0000-0000-0000-000000000003', 'completed', 100,
     NOW() - INTERVAL '65 days', NOW() - INTERVAL '62 days', NOW() - INTERVAL '45 days', NOW() - INTERVAL '45 days', NOW() - INTERVAL '45 days', 78.0, 'C+'),
     
    -- Nicole Martinez - Customer Success
    ('e0000001-0000-0000-0000-000000000020', 'l0000001-0000-0000-0000-000000000008', 'c0000001-0000-0000-0000-000000000006',
     'ch000001-0000-0000-0000-000000000004', 'in_progress', 55,
     NOW() - INTERVAL '22 days', NOW() - INTERVAL '20 days', NULL, NOW() + INTERVAL '8 days', NOW() - INTERVAL '1 day', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000021', 'l0000001-0000-0000-0000-000000000008', 'c0000001-0000-0000-0000-000000000007',
     'ch000001-0000-0000-0000-000000000003', 'overdue', 40,
     NOW() - INTERVAL '62 days', NOW() - INTERVAL '55 days', NULL, NOW() - INTERVAL '10 days', NOW() - INTERVAL '15 days', NULL, NULL),
     
    -- Additional enrollments for variety
    ('e0000001-0000-0000-0000-000000000022', 'l0000001-0000-0000-0000-000000000009', 'c0000001-0000-0000-0000-000000000001',
     'ch000001-0000-0000-0000-000000000001', 'in_progress', 40,
     NOW() - INTERVAL '45 days', NOW() - INTERVAL '40 days', NULL, NOW() + INTERVAL '15 days', NOW() - INTERVAL '3 days', NULL, NULL),
    ('e0000001-0000-0000-0000-000000000023', 'l0000001-0000-0000-0000-000000000010', 'c0000001-0000-0000-0000-000000000001',
     'ch000001-0000-0000-0000-000000000001', 'not_started', 0,
     NOW() - INTERVAL '40 days', NULL, NULL, NOW() + INTERVAL '15 days', NULL, NULL, NULL),
    ('e0000001-0000-0000-0000-000000000024', 'l0000001-0000-0000-0000-000000000012', 'c0000001-0000-0000-0000-000000000005',
     'ch000001-0000-0000-0000-000000000002', 'in_progress', 15,
     NOW() - INTERVAL '30 days', NOW() - INTERVAL '25 days', NULL, NOW() + INTERVAL '60 days', NOW() - INTERVAL '5 days', NULL, NULL)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- ACHIEVEMENTS
-- ============================================================================

INSERT INTO achievements (id, name, description, icon_url, points, criteria, is_active)
VALUES 
    ('ach00001-0000-0000-0000-000000000001', 'First Steps', 
     'Complete your first lesson', NULL, 10, '{"type": "lesson_count", "count": 1}', true),
    ('ach00001-0000-0000-0000-000000000002', 'Getting Started',
     'Complete your first module', NULL, 25, '{"type": "module_count", "count": 1}', true),
    ('ach00001-0000-0000-0000-000000000003', 'Course Completer',
     'Complete your first course', NULL, 50, '{"type": "course_count", "count": 1}', true),
    ('ach00001-0000-0000-0000-000000000004', 'Knowledge Seeker',
     'Enroll in 5 different courses', NULL, 30, '{"type": "enrollment_count", "count": 5}', true),
    ('ach00001-0000-0000-0000-000000000005', 'Fast Learner',
     'Complete a course before its due date', NULL, 40, '{"type": "early_completion"}', true),
    ('ach00001-0000-0000-0000-000000000006', 'Perfect Score',
     'Score 100% on any assessment', NULL, 35, '{"type": "perfect_score"}', true),
    ('ach00001-0000-0000-0000-000000000007', 'Dedicated Learner',
     'Complete 5 courses', NULL, 100, '{"type": "course_count", "count": 5}', true),
    ('ach00001-0000-0000-0000-000000000008', 'Security Champion',
     'Complete all security courses', NULL, 75, '{"type": "category_complete", "category": "Security"}', true),
    ('ach00001-0000-0000-0000-000000000009', 'Leadership Ready',
     'Complete the Leadership Fundamentals course', NULL, 60, '{"type": "specific_course", "course_id": "c0000001-0000-0000-0000-000000000005"}', true),
    ('ach00001-0000-0000-0000-000000000010', 'Tech Wizard',
     'Complete all development courses', NULL, 150, '{"type": "category_complete", "category": "Development"}', true)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- USER ACHIEVEMENTS
-- ============================================================================

INSERT INTO user_achievements (user_id, achievement_id, earned_at, metadata)
VALUES 
    -- Larry Patterson
    ('l0000001-0000-0000-0000-000000000001', 'ach00001-0000-0000-0000-000000000001', NOW() - INTERVAL '47 days', '{}'),
    ('l0000001-0000-0000-0000-000000000001', 'ach00001-0000-0000-0000-000000000002', NOW() - INTERVAL '40 days', '{}'),
    ('l0000001-0000-0000-0000-000000000001', 'ach00001-0000-0000-0000-000000000003', NOW() - INTERVAL '55 days', '{"course": "Cybersecurity Essentials"}'),
    
    -- Emma Wilson
    ('l0000001-0000-0000-0000-000000000002', 'ach00001-0000-0000-0000-000000000001', NOW() - INTERVAL '66 days', '{}'),
    ('l0000001-0000-0000-0000-000000000002', 'ach00001-0000-0000-0000-000000000002', NOW() - INTERVAL '60 days', '{}'),
    ('l0000001-0000-0000-0000-000000000002', 'ach00001-0000-0000-0000-000000000003', NOW() - INTERVAL '50 days', '{}'),
    ('l0000001-0000-0000-0000-000000000002', 'ach00001-0000-0000-0000-000000000008', NOW() - INTERVAL '50 days', '{}'),
    
    -- David Chen
    ('l0000001-0000-0000-0000-000000000005', 'ach00001-0000-0000-0000-000000000001', NOW() - INTERVAL '47 days', '{}'),
    ('l0000001-0000-0000-0000-000000000005', 'ach00001-0000-0000-0000-000000000002', NOW() - INTERVAL '40 days', '{}'),
    ('l0000001-0000-0000-0000-000000000005', 'ach00001-0000-0000-0000-000000000003', NOW() - INTERVAL '25 days', '{}'),
    ('l0000001-0000-0000-0000-000000000005', 'ach00001-0000-0000-0000-000000000004', NOW() - INTERVAL '28 days', '{}'),
    ('l0000001-0000-0000-0000-000000000005', 'ach00001-0000-0000-0000-000000000005', NOW() - INTERVAL '25 days', '{}'),
    ('l0000001-0000-0000-0000-000000000005', 'ach00001-0000-0000-0000-000000000006', NOW() - INTERVAL '58 days', '{}'),
    ('l0000001-0000-0000-0000-000000000005', 'ach00001-0000-0000-0000-000000000008', NOW() - INTERVAL '58 days', '{}'),
    
    -- Jessica Davis
    ('l0000001-0000-0000-0000-000000000004', 'ach00001-0000-0000-0000-000000000001', NOW() - INTERVAL '65 days', '{}'),
    ('l0000001-0000-0000-0000-000000000004', 'ach00001-0000-0000-0000-000000000002', NOW() - INTERVAL '58 days', '{}'),
    ('l0000001-0000-0000-0000-000000000004', 'ach00001-0000-0000-0000-000000000003', NOW() - INTERVAL '15 days', '{}')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- CERTIFICATES
-- ============================================================================

INSERT INTO certificates (id, user_id, course_id, enrollment_id, certificate_number, status, issued_at, expires_at, metadata)
VALUES 
    ('cert0001-0000-0000-0000-000000000001', 'l0000001-0000-0000-0000-000000000001', 'c0000001-0000-0000-0000-000000000007',
     'e0000001-0000-0000-0000-000000000003', 'CERT-20240115-A1B2C3D4', 'issued', 
     NOW() - INTERVAL '55 days', NULL, '{"score": 92.5, "grade": "A"}'),
     
    ('cert0001-0000-0000-0000-000000000002', 'l0000001-0000-0000-0000-000000000002', 'c0000001-0000-0000-0000-000000000006',
     'e0000001-0000-0000-0000-000000000004', 'CERT-20240120-E5F6G7H8', 'issued',
     NOW() - INTERVAL '20 days', NULL, '{"score": 88.0, "grade": "B+"}'),
    ('cert0001-0000-0000-0000-000000000003', 'l0000001-0000-0000-0000-000000000002', 'c0000001-0000-0000-0000-000000000007',
     'e0000001-0000-0000-0000-000000000005', 'CERT-20240112-I9J0K1L2', 'issued',
     NOW() - INTERVAL '50 days', NULL, '{"score": 95.0, "grade": "A"}'),
     
    ('cert0001-0000-0000-0000-000000000004', 'l0000001-0000-0000-0000-000000000004', 'c0000001-0000-0000-0000-000000000006',
     'e0000001-0000-0000-0000-000000000010', 'CERT-20240125-M3N4O5P6', 'issued',
     NOW() - INTERVAL '15 days', NULL, '{"score": 90.0, "grade": "A-"}'),
    ('cert0001-0000-0000-0000-000000000005', 'l0000001-0000-0000-0000-000000000004', 'c0000001-0000-0000-0000-000000000007',
     'e0000001-0000-0000-0000-000000000011', 'CERT-20240110-Q7R8S9T0', 'issued',
     NOW() - INTERVAL '52 days', NULL, '{"score": 87.5, "grade": "B+"}'),
     
    ('cert0001-0000-0000-0000-000000000006', 'l0000001-0000-0000-0000-000000000005', 'c0000001-0000-0000-0000-000000000001',
     'e0000001-0000-0000-0000-000000000012', 'CERT-20240128-U1V2W3X4', 'issued',
     NOW() - INTERVAL '25 days', NULL, '{"score": 98.0, "grade": "A+"}'),
    ('cert0001-0000-0000-0000-000000000007', 'l0000001-0000-0000-0000-000000000005', 'c0000001-0000-0000-0000-000000000007',
     'e0000001-0000-0000-0000-000000000015', 'CERT-20240108-Y5Z6A7B8', 'issued',
     NOW() - INTERVAL '58 days', NULL, '{"score": 100.0, "grade": "A+"}'),
     
    ('cert0001-0000-0000-0000-000000000008', 'l0000001-0000-0000-0000-000000000006', 'c0000001-0000-0000-0000-000000000007',
     'e0000001-0000-0000-0000-000000000017', 'CERT-20240115-C9D0E1F2', 'issued',
     NOW() - INTERVAL '48 days', NULL, '{"score": 82.0, "grade": "B"}'),
     
    ('cert0001-0000-0000-0000-000000000009', 'l0000001-0000-0000-0000-000000000007', 'c0000001-0000-0000-0000-000000000007',
     'e0000001-0000-0000-0000-000000000019', 'CERT-20240118-G3H4I5J6', 'issued',
     NOW() - INTERVAL '45 days', NULL, '{"score": 78.0, "grade": "C+"}')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- CERTIFICATE ASSETS
-- ============================================================================

INSERT INTO certificate_assets (certificate_id, file_type, file_name, file_path, file_size_bytes, verification_code, is_primary)
VALUES 
    ('cert0001-0000-0000-0000-000000000001', 'pdf', 'certificate_CERT-20240115-A1B2C3D4.pdf', 
     '/certificates/2024/01/CERT-20240115-A1B2C3D4.pdf', 245678, 'VER-A1B2C3D4E5F6', true),
    ('cert0001-0000-0000-0000-000000000006', 'pdf', 'certificate_CERT-20240128-U1V2W3X4.pdf',
     '/certificates/2024/01/CERT-20240128-U1V2W3X4.pdf', 251234, 'VER-U1V2W3X4Y5Z6', true),
    ('cert0001-0000-0000-0000-000000000007', 'pdf', 'certificate_CERT-20240108-Y5Z6A7B8.pdf',
     '/certificates/2024/01/CERT-20240108-Y5Z6A7B8.pdf', 248901, 'VER-Y5Z6A7B8C9D0', true)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- NOTIFICATIONS
-- ============================================================================

INSERT INTO notifications (user_id, type, title, message, link, is_read, read_at, metadata, created_at)
VALUES 
    -- Larry Patterson notifications
    ('l0000001-0000-0000-0000-000000000001', 'enrollment', 'New Course Assigned',
     'You have been enrolled in "Introduction to TypeScript" as part of the Engineering Onboarding cohort.',
     '/my-learning', false, NULL, '{"course_id": "c0000001-0000-0000-0000-000000000001"}', NOW() - INTERVAL '50 days'),
    ('l0000001-0000-0000-0000-000000000001', 'deadline', 'Upcoming Deadline',
     'Your TypeScript course is due in 15 days. You are currently at 65% progress.',
     '/course/c0000001-0000-0000-0000-000000000001', false, NULL, '{}', NOW() - INTERVAL '1 day'),
    ('l0000001-0000-0000-0000-000000000001', 'achievement', 'Achievement Unlocked!',
     'Congratulations! You earned the "Course Completer" badge for completing Cybersecurity Essentials.',
     '/achievements', true, NOW() - INTERVAL '54 days', '{}', NOW() - INTERVAL '55 days'),
     
    -- Emma Wilson notifications
    ('l0000001-0000-0000-0000-000000000002', 'completion', 'Course Completed!',
     'You have successfully completed "Effective Communication". Your certificate is ready.',
     '/certificates', true, NOW() - INTERVAL '19 days', '{}', NOW() - INTERVAL '20 days'),
    ('l0000001-0000-0000-0000-000000000002', 'achievement', 'Security Champion!',
     'You have earned the "Security Champion" badge for completing all security courses.',
     '/achievements', true, NOW() - INTERVAL '49 days', '{}', NOW() - INTERVAL '50 days'),
     
    -- David Chen notifications
    ('l0000001-0000-0000-0000-000000000005', 'completion', 'Course Completed!',
     'Excellent work! You completed "Introduction to TypeScript" with a perfect score.',
     '/certificates', true, NOW() - INTERVAL '24 days', '{}', NOW() - INTERVAL '25 days'),
    ('l0000001-0000-0000-0000-000000000005', 'achievement', 'Perfect Score!',
     'Amazing! You scored 100% on the Cybersecurity Essentials assessment.',
     '/achievements', true, NOW() - INTERVAL '57 days', '{}', NOW() - INTERVAL '58 days'),
     
    -- Nicole Martinez - overdue notification
    ('l0000001-0000-0000-0000-000000000008', 'deadline', 'Course Overdue',
     'Your "Cybersecurity Essentials" course is now overdue. Please complete it as soon as possible.',
     '/course/c0000001-0000-0000-0000-000000000007', false, NULL, '{"days_overdue": 10}', NOW() - INTERVAL '10 days'),
     
    -- Announcement notifications
    ('l0000001-0000-0000-0000-000000000001', 'announcement', 'Welcome to Engineering Onboarding!',
     'Dr. James Wilson has posted a new announcement for your cohort.',
     '/announcements', true, NOW() - INTERVAL '49 days', '{}', NOW() - INTERVAL '50 days'),
    ('l0000001-0000-0000-0000-000000000004', 'announcement', 'Leadership Workshop Reminder',
     'Don''t forget: the in-person Leadership Workshop is scheduled for next week.',
     '/cohort/ch000001-0000-0000-0000-000000000002', false, NULL, '{}', NOW() - INTERVAL '2 days')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- INSTRUCTOR ANNOUNCEMENTS
-- ============================================================================

INSERT INTO instructor_announcements (instructor_id, cohort_id, course_id, title, content, is_pinned, is_published, priority, published_at)
VALUES 
    ('i0000001-0000-0000-0000-000000000001', 'ch000001-0000-0000-0000-000000000001', NULL,
     'Welcome to Engineering Onboarding!',
     'Welcome to the Q1 2024 Engineering Onboarding cohort! I''m excited to guide you through this learning journey. Please start with the TypeScript course and don''t hesitate to reach out with questions.',
     true, true, 1, NOW() - INTERVAL '55 days'),
    ('i0000001-0000-0000-0000-000000000001', 'ch000001-0000-0000-0000-000000000001', NULL,
     'Weekly Check-in Reminder',
     'Just a reminder that our weekly check-in session is every Wednesday at 2pm EST. Join link: https://meet.example.com/eng-weekly',
     false, true, 0, NOW() - INTERVAL '7 days'),
    ('i0000001-0000-0000-0000-000000000002', 'ch000001-0000-0000-0000-000000000002', NULL,
     'Leadership Workshop Next Week',
     'Our in-person Leadership Workshop is scheduled for next Tuesday in Conference Room A. Please come prepared with your leadership challenges to discuss.',
     true, true, 1, NOW() - INTERVAL '5 days'),
    ('i0000001-0000-0000-0000-000000000004', 'ch000001-0000-0000-0000-000000000003', NULL,
     'Security Training Deadline Approaching',
     'Please ensure you complete all security training modules by the end of this month. This is a mandatory compliance requirement.',
     true, true, 2, NOW() - INTERVAL '20 days'),
    ('i0000001-0000-0000-0000-000000000001', NULL, 'c0000001-0000-0000-0000-000000000001',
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
    ('l0000001-0000-0000-0000-000000000001', 'lesson_completed', 'lesson', 'ls000001-0000-0000-0000-000000000010',
     'Optional and Readonly Properties', 'c0000001-0000-0000-0000-000000000001', 'ch000001-0000-0000-0000-000000000001',
     '{"module": "Interfaces & Type Aliases"}', NOW() - INTERVAL '1 day'),
    ('l0000001-0000-0000-0000-000000000005', 'lesson_started', 'lesson', 'ls000001-0000-0000-0000-000000000024',
     'Component Composition', 'c0000001-0000-0000-0000-000000000002', 'ch000001-0000-0000-0000-000000000001',
     '{}', NOW() - INTERVAL '1 day'),
    ('l0000001-0000-0000-0000-000000000004', 'lesson_completed', 'lesson', 'ls000001-0000-0000-0000-000000000042',
     'Leadership Styles', 'c0000001-0000-0000-0000-000000000005', 'ch000001-0000-0000-0000-000000000002',
     '{}', NOW() - INTERVAL '1 day'),
    ('l0000001-0000-0000-0000-000000000006', 'module_completed', 'module', 'm0000001-0000-0000-0000-000000000003',
     'Excel Charts & Visualization', 'c0000001-0000-0000-0000-000000000010', NULL,
     '{}', NOW() - INTERVAL '2 days'),
    ('l0000001-0000-0000-0000-000000000005', 'course_completed', 'course', 'c0000001-0000-0000-0000-000000000001',
     'Introduction to TypeScript', 'c0000001-0000-0000-0000-000000000001', 'ch000001-0000-0000-0000-000000000001',
     '{"score": 98.0}', NOW() - INTERVAL '25 days'),
    ('l0000001-0000-0000-0000-000000000005', 'certificate_earned', 'certificate', 'cert0001-0000-0000-0000-000000000006',
     'Introduction to TypeScript', 'c0000001-0000-0000-0000-000000000001', 'ch000001-0000-0000-0000-000000000001',
     '{"certificate_number": "CERT-20240128-U1V2W3X4"}', NOW() - INTERVAL '25 days'),
    ('l0000001-0000-0000-0000-000000000002', 'lesson_started', 'lesson', NULL,
     'Risk Assessment Fundamentals', 'c0000001-0000-0000-0000-000000000009', NULL,
     '{}', NOW() - INTERVAL '2 days'),
    ('l0000001-0000-0000-0000-000000000003', 'lesson_completed', 'lesson', 'ls000001-0000-0000-0000-000000000052',
     'Security Terminology', 'c0000001-0000-0000-0000-000000000007', 'ch000001-0000-0000-0000-000000000003',
     '{}', NOW() - INTERVAL '3 days'),
    ('l0000001-0000-0000-0000-000000000008', 'enrollment_created', 'enrollment', 'e0000001-0000-0000-0000-000000000020',
     'Effective Communication', 'c0000001-0000-0000-0000-000000000006', 'ch000001-0000-0000-0000-000000000004',
     '{}', NOW() - INTERVAL '22 days'),
    ('l0000001-0000-0000-0000-000000000007', 'lesson_started', 'lesson', 'ls000001-0000-0000-0000-000000000041',
     'The Leadership Journey', 'c0000001-0000-0000-0000-000000000005', 'ch000001-0000-0000-0000-000000000002',
     '{}', NOW() - INTERVAL '4 days')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- REPORT DEFINITIONS
-- ============================================================================

INSERT INTO report_definitions (id, name, description, report_type, query_config, filters, is_scheduled, schedule_cron, created_by)
VALUES 
    ('rpt00001-0000-0000-0000-000000000001', 'Weekly Progress Report',
     'Summary of learner progress across all active cohorts', 'cohort_summary',
     '{"include_metrics": ["completions", "progress", "overdue"]}',
     '{"status": ["in_progress", "overdue"]}',
     true, '0 8 * * 1', 'a0000001-0000-0000-0000-000000000001'),
    ('rpt00001-0000-0000-0000-000000000002', 'Monthly Certificate Report',
     'All certificates issued in the past month', 'certificate_report',
     '{"date_range": "last_30_days"}',
     '{"status": "issued"}',
     true, '0 9 1 * *', 'a0000001-0000-0000-0000-000000000001'),
    ('rpt00001-0000-0000-0000-000000000003', 'Course Analytics Dashboard',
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
    ('a0000001-0000-0000-0000-000000000001', 'CREATE', 'cohort', 'ch000001-0000-0000-0000-000000000001',
     NULL, '{"name": "Q1 2024 Engineering Onboarding"}', '192.168.1.100', NOW() - INTERVAL '60 days'),
    ('a0000001-0000-0000-0000-000000000001', 'UPDATE', 'user', 'l0000001-0000-0000-0000-000000000001',
     '{"role": "learner"}', '{"role": "learner", "department": "Engineering"}', '192.168.1.100', NOW() - INTERVAL '55 days'),
    ('i0000001-0000-0000-0000-000000000001', 'CREATE', 'enrollment', 'e0000001-0000-0000-0000-000000000001',
     NULL, '{"user_id": "l0000001-0000-0000-0000-000000000001", "course_id": "c0000001-0000-0000-0000-000000000001"}',
     '192.168.1.101', NOW() - INTERVAL '50 days'),
    ('a0000001-0000-0000-0000-000000000002', 'UPDATE', 'course', 'c0000001-0000-0000-0000-000000000001',
     '{"is_featured": false}', '{"is_featured": true}', '192.168.1.102', NOW() - INTERVAL '45 days'),
    ('a0000001-0000-0000-0000-000000000001', 'CREATE', 'certificate', 'cert0001-0000-0000-0000-000000000001',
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
    ('module', 2001, 'm0000001-0000-0000-0000-000000000001', 'CREATE', 'success', NOW() - INTERVAL '90 days'),
    ('lesson', 3001, 'ls000001-0000-0000-0000-000000000001', 'CREATE', 'success', NOW() - INTERVAL '90 days'),
    ('course', 1001, 'c0000001-0000-0000-0000-000000000001', 'UPDATE', 'success', NOW() - INTERVAL '30 days')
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
