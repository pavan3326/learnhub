CREATE SCHEMA IF NOT EXISTS "learnhub";
--> statement-breakpoint
CREATE TABLE "learnhub"."achievements" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "name" varchar(255) NOT NULL,
        "description" text,
        "icon_url" text,
        "criteria" jsonb DEFAULT '{}'::jsonb,
        "points" integer DEFAULT 0,
        "is_active" boolean DEFAULT true,
        "created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."audit_log" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid,
        "action" varchar(100) NOT NULL,
        "entity_type" varchar(100) NOT NULL,
        "entity_id" uuid,
        "old_values" jsonb,
        "new_values" jsonb,
        "ip_address" text,
        "user_agent" text,
        "created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."certificates" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid NOT NULL,
        "course_id" uuid NOT NULL,
        "enrollment_id" uuid NOT NULL,
        "certificate_number" varchar(100) NOT NULL,
        "status" text DEFAULT 'issued',
        "issued_at" timestamp with time zone DEFAULT now(),
        "expires_at" timestamp with time zone,
        "revoked_at" timestamp with time zone,
        "revocation_reason" text,
        "metadata" jsonb DEFAULT '{}'::jsonb,
        "created_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "certificates_certificate_number_unique" UNIQUE("certificate_number")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_assessment_questions" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "assessment_id" uuid NOT NULL,
        "question_id" uuid NOT NULL,
        "order_index" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_assessments" (
        "assessment_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "assessment_key" varchar(255) NOT NULL,
        "title" text NOT NULL,
        "description" text,
        "assessment_type" text DEFAULT 'quiz',
        "time_limit_mins" integer,
        "max_attempts" integer,
        "pass_score_percent" integer,
        "shuffle_questions" boolean DEFAULT false,
        "shuffle_options" boolean DEFAULT false,
        "show_results_mode" text DEFAULT 'after_submit',
        "status" text DEFAULT 'draft',
        "published_at" timestamp with time zone,
        "version_no" integer DEFAULT 1,
        "created_by" uuid,
        "updated_by" uuid,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "cms_assessments_assessment_key_unique" UNIQUE("assessment_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_asset_folders" (
        "folder_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "name" varchar(255) NOT NULL,
        "parent_folder_id" uuid,
        "path" text NOT NULL,
        "created_by" uuid,
        "created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_assets" (
        "asset_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "name" varchar(255),
        "original_filename" varchar(500),
        "file_name" text,
        "file_type" text,
        "category" text DEFAULT 'other',
        "storage_url" text NOT NULL,
        "file_size_bytes" bigint,
        "object_path" text,
        "alt_text" text,
        "caption" text,
        "thumbnail_url" text,
        "metadata" jsonb DEFAULT '{}'::jsonb,
        "uploaded_by" uuid,
        "folder_id" uuid,
        "tags" text[],
        "is_public" boolean DEFAULT false,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_badge_rules" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "badge_id" uuid NOT NULL,
        "rule_type" text NOT NULL,
        "rule_params" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_badges" (
        "badge_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "badge_key" varchar(255) NOT NULL,
        "title" text NOT NULL,
        "description" text,
        "icon_asset_id" uuid,
        "status" text DEFAULT 'draft',
        "published_at" timestamp with time zone,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "cms_badges_badge_key_unique" UNIQUE("badge_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_certification_rules" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "cert_id" uuid NOT NULL,
        "rule_type" text NOT NULL,
        "rule_params" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_certifications" (
        "cert_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "cert_key" varchar(255) NOT NULL,
        "title" text NOT NULL,
        "description" text,
        "validity_days" integer,
        "certificate_template_asset_id" uuid,
        "status" text DEFAULT 'draft',
        "published_at" timestamp with time zone,
        "version_no" integer DEFAULT 1,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "cms_certifications_cert_key_unique" UNIQUE("cert_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_content_assignments" (
        "assignment_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "entity_type" text NOT NULL,
        "entity_id" uuid NOT NULL,
        "assignee_id" uuid NOT NULL,
        "assigned_by" uuid,
        "assignment_type" text NOT NULL,
        "priority" text DEFAULT 'normal',
        "due_at" timestamp with time zone,
        "status" text DEFAULT 'pending',
        "notes" text,
        "completed_at" timestamp with time zone,
        "created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_entity_versions" (
        "version_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "entity_type" text NOT NULL,
        "entity_id" uuid NOT NULL,
        "version_no" integer NOT NULL,
        "snapshot" jsonb DEFAULT '{}'::jsonb NOT NULL,
        "created_by" uuid,
        "created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_faqs" (
        "faq_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "question" text NOT NULL,
        "answer" text NOT NULL,
        "status" text DEFAULT 'draft',
        "published_at" timestamp with time zone,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_features" (
        "feature_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "feature_key" varchar(255) NOT NULL,
        "title" text NOT NULL,
        "description" text,
        "status" text DEFAULT 'draft',
        "published_at" timestamp with time zone,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "cms_features_feature_key_unique" UNIQUE("feature_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_glossary_terms" (
        "term_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "term_key" varchar(255) NOT NULL,
        "term" text NOT NULL,
        "definition" text NOT NULL,
        "examples" jsonb DEFAULT '[]'::jsonb,
        "status" text DEFAULT 'draft',
        "published_at" timestamp with time zone,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "cms_glossary_terms_term_key_unique" UNIQUE("term_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_learning_path_units" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "path_id" uuid NOT NULL,
        "unit_id" uuid NOT NULL,
        "order_index" integer NOT NULL,
        "is_required" boolean DEFAULT true
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_learning_paths" (
        "path_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "path_key" varchar(255) NOT NULL,
        "title" text NOT NULL,
        "description" text,
        "objective" text,
        "status" text DEFAULT 'draft',
        "published_at" timestamp with time zone,
        "version_no" integer DEFAULT 1,
        "created_by" uuid,
        "updated_by" uuid,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "cms_learning_paths_path_key_unique" UNIQUE("path_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_learning_units" (
        "unit_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "content_key" varchar(255) NOT NULL,
        "title" text NOT NULL,
        "summary" text,
        "unit_type" text DEFAULT 'reading',
        "difficulty" text,
        "estimated_duration_mins" integer,
        "prerequisites" jsonb DEFAULT '[]'::jsonb,
        "resources" jsonb DEFAULT '[]'::jsonb,
        "status" text DEFAULT 'draft',
        "published_at" timestamp with time zone,
        "version_no" integer DEFAULT 1,
        "created_by" uuid,
        "updated_by" uuid,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "cms_learning_units_content_key_unique" UNIQUE("content_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_module_units" (
        "module_id" uuid NOT NULL,
        "unit_id" uuid NOT NULL,
        "order_index" integer NOT NULL,
        "is_required" boolean DEFAULT true,
        "prerequisites" jsonb
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_modules" (
        "module_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "module_key" varchar(255) NOT NULL,
        "title" text NOT NULL,
        "short_description" text,
        "long_description" text,
        "estimated_duration_mins" integer,
        "status" text DEFAULT 'draft',
        "published_at" timestamp with time zone,
        "version_no" integer DEFAULT 1,
        "created_by" uuid,
        "updated_by" uuid,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "cms_modules_module_key_unique" UNIQUE("module_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_path_assessments" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "path_id" uuid NOT NULL,
        "assessment_id" uuid NOT NULL,
        "mode" text DEFAULT 'required',
        "required_pass" boolean DEFAULT false,
        "order_index" integer DEFAULT 1
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_product_faqs" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "product_id" uuid NOT NULL,
        "faq_id" uuid NOT NULL,
        "order_index" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_product_features" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "product_id" uuid NOT NULL,
        "feature_id" uuid NOT NULL,
        "order_index" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_product_modules" (
        "product_id" uuid NOT NULL,
        "module_id" uuid NOT NULL,
        "order_index" integer NOT NULL,
        "is_required" boolean DEFAULT true,
        "prerequisites" jsonb
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_product_paths" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "product_id" uuid NOT NULL,
        "path_id" uuid NOT NULL,
        "order_index" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_product_personas" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "product_id" uuid NOT NULL,
        "persona_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_product_topics" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "product_id" uuid NOT NULL,
        "topic_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_products" (
        "product_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "product_key" varchar(255) NOT NULL,
        "title" text NOT NULL,
        "short_description" text,
        "long_description" text,
        "learning_objectives" jsonb DEFAULT '[]'::jsonb,
        "difficulty" text,
        "estimated_duration_mins" integer,
        "compliance_category" text,
        "validity_days" integer,
        "thumbnail_asset_id" uuid,
        "tags" jsonb DEFAULT '[]'::jsonb,
        "status" text DEFAULT 'draft',
        "published_at" timestamp with time zone,
        "version_no" integer DEFAULT 1,
        "created_by" uuid,
        "updated_by" uuid,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "cms_products_product_key_unique" UNIQUE("product_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_question_options" (
        "option_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "question_id" uuid NOT NULL,
        "option_text" text NOT NULL,
        "is_correct" boolean DEFAULT false,
        "order_index" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_questions" (
        "question_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "question_key" varchar(255) NOT NULL,
        "question_type" text NOT NULL,
        "question_text" text NOT NULL,
        "explanation" text,
        "points" integer DEFAULT 1,
        "metadata" jsonb DEFAULT '{}'::jsonb,
        "created_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "cms_questions_question_key_unique" UNIQUE("question_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_review_comments" (
        "comment_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "entity_type" text NOT NULL,
        "entity_id" uuid NOT NULL,
        "block_id" uuid,
        "author_id" uuid NOT NULL,
        "parent_comment_id" uuid,
        "body" text NOT NULL,
        "severity" text DEFAULT 'info',
        "is_resolved" boolean DEFAULT false,
        "resolved_by" uuid,
        "resolved_at" timestamp with time zone,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_role_permissions" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "role_id" uuid NOT NULL,
        "permission" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_role_personas" (
        "persona_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "persona_key" varchar(255) NOT NULL,
        "name" text NOT NULL,
        "description" text,
        CONSTRAINT "cms_role_personas_persona_key_unique" UNIQUE("persona_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_roles" (
        "role_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "role_key" text NOT NULL,
        "display_name" varchar(100) NOT NULL,
        "description" text,
        "is_system_role" boolean DEFAULT true,
        "created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_skill_categories" (
        "category_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "category_key" varchar(255) NOT NULL,
        "name" text NOT NULL,
        CONSTRAINT "cms_skill_categories_category_key_unique" UNIQUE("category_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_skills" (
        "skill_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "skill_key" varchar(255) NOT NULL,
        "name" text NOT NULL,
        "category_id" uuid,
        "description" text,
        CONSTRAINT "cms_skills_skill_key_unique" UNIQUE("skill_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_tenants" (
        "tenant_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_key" varchar(100) NOT NULL,
        "name" text NOT NULL,
        "status" text DEFAULT 'active',
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "cms_tenants_tenant_key_unique" UNIQUE("tenant_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_topics" (
        "topic_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "topic_key" varchar(255) NOT NULL,
        "name" text NOT NULL,
        "description" text,
        CONSTRAINT "cms_topics_topic_key_unique" UNIQUE("topic_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_unit_assessments" (
        "unit_id" uuid NOT NULL,
        "assessment_id" uuid NOT NULL,
        "assessment_position" text DEFAULT 'end',
        "is_required" boolean DEFAULT true
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_unit_blocks" (
        "block_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "unit_id" uuid NOT NULL,
        "block_type" text NOT NULL,
        "order_index" integer NOT NULL,
        "content_data" jsonb DEFAULT '{}'::jsonb NOT NULL,
        "asset_id" uuid,
        "created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_unit_faqs" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "unit_id" uuid NOT NULL,
        "faq_id" uuid NOT NULL,
        "order_index" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_unit_skills" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "unit_id" uuid NOT NULL,
        "skill_id" uuid NOT NULL,
        "proficiency_level" text
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_unit_topics" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "unit_id" uuid NOT NULL,
        "topic_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_user_roles" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid NOT NULL,
        "role_id" uuid NOT NULL,
        "assigned_by" uuid,
        "assigned_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_workflow_events" (
        "event_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid,
        "entity_type" text NOT NULL,
        "entity_id" uuid NOT NULL,
        "action" text NOT NULL,
        "from_status" text,
        "to_status" text,
        "actor_user_id" uuid,
        "notes" text,
        "created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cohort_courses" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "cohort_id" uuid NOT NULL,
        "course_id" uuid NOT NULL,
        "due_date" date,
        "is_mandatory" boolean DEFAULT true,
        "assigned_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cohort_instructors" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "cohort_id" uuid NOT NULL,
        "instructor_id" uuid NOT NULL,
        "is_primary" boolean DEFAULT false,
        "assigned_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cohort_members" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "cohort_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "joined_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cohorts" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "name" varchar(255) NOT NULL,
        "description" text,
        "start_date" date,
        "end_date" date,
        "max_capacity" integer,
        "is_active" boolean DEFAULT true,
        "timezone" varchar(50) DEFAULT 'UTC',
        "meeting_link" text,
        "welcome_message" text,
        "created_by" uuid,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."course_prerequisites" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "course_id" uuid NOT NULL,
        "prerequisite_course_id" uuid NOT NULL,
        "is_mandatory" boolean DEFAULT true,
        "created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."courses" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "strapi_id" bigint NOT NULL,
        "title" varchar(500) NOT NULL,
        "description" text,
        "category" varchar(100),
        "thumbnail_url" text,
        "duration_minutes" integer DEFAULT 0,
        "difficulty_level" varchar(50),
        "enrollment_mode" text DEFAULT 'self_paced',
        "is_published" boolean DEFAULT false,
        "is_featured" boolean DEFAULT false,
        "instructor_id" uuid,
        "tags" text[],
        "learning_objectives" text[],
        "target_audience" text,
        "estimated_completion_hours" integer,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "courses_strapi_id_unique" UNIQUE("strapi_id")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."enrollments" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid NOT NULL,
        "course_id" uuid NOT NULL,
        "cohort_id" uuid,
        "status" text DEFAULT 'not_started' NOT NULL,
        "progress" integer DEFAULT 0,
        "enrolled_at" timestamp with time zone DEFAULT now(),
        "started_at" timestamp with time zone,
        "completed_at" timestamp with time zone,
        "due_date" date,
        "last_accessed_at" timestamp with time zone,
        "score" integer,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."lesson_progress" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid NOT NULL,
        "lesson_id" uuid NOT NULL,
        "module_progress_id" uuid,
        "status" text DEFAULT 'not_started',
        "progress" integer DEFAULT 0,
        "time_spent_seconds" integer DEFAULT 0,
        "started_at" timestamp with time zone,
        "completed_at" timestamp with time zone,
        "last_position_seconds" integer DEFAULT 0,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."lessons" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "strapi_id" bigint NOT NULL,
        "module_id" uuid NOT NULL,
        "title" varchar(500) NOT NULL,
        "description" text,
        "content_type" varchar(50) DEFAULT 'video',
        "duration_minutes" integer DEFAULT 0,
        "order_index" integer DEFAULT 0,
        "is_mandatory" boolean DEFAULT true,
        "video_url" text,
        "thumbnail_url" text,
        "transcript" text,
        "resources" jsonb DEFAULT '[]'::jsonb,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "lessons_strapi_id_unique" UNIQUE("strapi_id")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."module_progress" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid NOT NULL,
        "module_id" uuid NOT NULL,
        "enrollment_id" uuid NOT NULL,
        "status" text DEFAULT 'not_started',
        "progress" integer DEFAULT 0,
        "started_at" timestamp with time zone,
        "completed_at" timestamp with time zone,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."modules" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "strapi_id" bigint NOT NULL,
        "course_id" uuid NOT NULL,
        "title" varchar(500) NOT NULL,
        "description" text,
        "order_index" integer DEFAULT 0,
        "duration_minutes" integer DEFAULT 0,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "modules_strapi_id_unique" UNIQUE("strapi_id")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."notifications" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid NOT NULL,
        "type" text NOT NULL,
        "title" varchar(255) NOT NULL,
        "message" text NOT NULL,
        "link" text,
        "is_read" boolean DEFAULT false,
        "read_at" timestamp with time zone,
        "metadata" jsonb DEFAULT '{}'::jsonb,
        "created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."strapi_sync_log" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "entity_type" varchar(100) NOT NULL,
        "strapi_id" bigint NOT NULL,
        "local_id" uuid NOT NULL,
        "sync_action" varchar(50) NOT NULL,
        "sync_status" varchar(50) DEFAULT 'success',
        "error_message" text,
        "synced_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."user_achievements" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid NOT NULL,
        "achievement_id" uuid NOT NULL,
        "earned_at" timestamp with time zone DEFAULT now(),
        "metadata" jsonb DEFAULT '{}'::jsonb
);
--> statement-breakpoint
CREATE TABLE "learnhub"."user_sessions" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid NOT NULL,
        "session_token" varchar(255) NOT NULL,
        "expires_at" timestamp with time zone NOT NULL,
        "ip_address" text,
        "user_agent" text,
        "created_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "user_sessions_session_token_unique" UNIQUE("session_token")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."users" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "username" varchar(100) NOT NULL,
        "email" varchar(255) NOT NULL,
        "password_hash" varchar(255) NOT NULL,
        "name" varchar(255) NOT NULL,
        "role" text DEFAULT 'learner' NOT NULL,
        "avatar_url" text,
        "department" varchar(100),
        "job_title" varchar(100),
        "is_active" boolean DEFAULT true,
        "email_verified" boolean DEFAULT false,
        "last_login_at" timestamp with time zone,
        "created_at" timestamp with time zone DEFAULT now(),
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "users_username_unique" UNIQUE("username"),
        CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "learnhub"."audit_log" ADD CONSTRAINT "audit_log_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."certificates" ADD CONSTRAINT "certificates_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."certificates" ADD CONSTRAINT "certificates_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "learnhub"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."certificates" ADD CONSTRAINT "certificates_enrollment_id_enrollments_id_fk" FOREIGN KEY ("enrollment_id") REFERENCES "learnhub"."enrollments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_assessment_questions" ADD CONSTRAINT "cms_assessment_questions_assessment_id_cms_assessments_assessment_id_fk" FOREIGN KEY ("assessment_id") REFERENCES "learnhub"."cms_assessments"("assessment_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_assessment_questions" ADD CONSTRAINT "cms_assessment_questions_question_id_cms_questions_question_id_fk" FOREIGN KEY ("question_id") REFERENCES "learnhub"."cms_questions"("question_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_assessments" ADD CONSTRAINT "cms_assessments_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_assessments" ADD CONSTRAINT "cms_assessments_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_assessments" ADD CONSTRAINT "cms_assessments_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_asset_folders" ADD CONSTRAINT "cms_asset_folders_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_asset_folders" ADD CONSTRAINT "cms_asset_folders_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_assets" ADD CONSTRAINT "cms_assets_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_assets" ADD CONSTRAINT "cms_assets_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_badge_rules" ADD CONSTRAINT "cms_badge_rules_badge_id_cms_badges_badge_id_fk" FOREIGN KEY ("badge_id") REFERENCES "learnhub"."cms_badges"("badge_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_badges" ADD CONSTRAINT "cms_badges_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_badges" ADD CONSTRAINT "cms_badges_icon_asset_id_cms_assets_asset_id_fk" FOREIGN KEY ("icon_asset_id") REFERENCES "learnhub"."cms_assets"("asset_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_certification_rules" ADD CONSTRAINT "cms_certification_rules_cert_id_cms_certifications_cert_id_fk" FOREIGN KEY ("cert_id") REFERENCES "learnhub"."cms_certifications"("cert_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_certifications" ADD CONSTRAINT "cms_certifications_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_certifications" ADD CONSTRAINT "cms_certifications_certificate_template_asset_id_cms_assets_asset_id_fk" FOREIGN KEY ("certificate_template_asset_id") REFERENCES "learnhub"."cms_assets"("asset_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_content_assignments" ADD CONSTRAINT "cms_content_assignments_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_content_assignments" ADD CONSTRAINT "cms_content_assignments_assignee_id_users_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_content_assignments" ADD CONSTRAINT "cms_content_assignments_assigned_by_users_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_entity_versions" ADD CONSTRAINT "cms_entity_versions_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_entity_versions" ADD CONSTRAINT "cms_entity_versions_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_faqs" ADD CONSTRAINT "cms_faqs_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_features" ADD CONSTRAINT "cms_features_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_glossary_terms" ADD CONSTRAINT "cms_glossary_terms_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_learning_path_units" ADD CONSTRAINT "cms_learning_path_units_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_learning_path_units" ADD CONSTRAINT "cms_learning_path_units_path_id_cms_learning_paths_path_id_fk" FOREIGN KEY ("path_id") REFERENCES "learnhub"."cms_learning_paths"("path_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_learning_path_units" ADD CONSTRAINT "cms_learning_path_units_unit_id_cms_learning_units_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "learnhub"."cms_learning_units"("unit_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_learning_paths" ADD CONSTRAINT "cms_learning_paths_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_learning_paths" ADD CONSTRAINT "cms_learning_paths_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_learning_paths" ADD CONSTRAINT "cms_learning_paths_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_learning_units" ADD CONSTRAINT "cms_learning_units_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_learning_units" ADD CONSTRAINT "cms_learning_units_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_learning_units" ADD CONSTRAINT "cms_learning_units_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_module_units" ADD CONSTRAINT "cms_module_units_module_id_cms_modules_module_id_fk" FOREIGN KEY ("module_id") REFERENCES "learnhub"."cms_modules"("module_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_module_units" ADD CONSTRAINT "cms_module_units_unit_id_cms_learning_units_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "learnhub"."cms_learning_units"("unit_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_modules" ADD CONSTRAINT "cms_modules_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_modules" ADD CONSTRAINT "cms_modules_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_modules" ADD CONSTRAINT "cms_modules_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_path_assessments" ADD CONSTRAINT "cms_path_assessments_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_path_assessments" ADD CONSTRAINT "cms_path_assessments_path_id_cms_learning_paths_path_id_fk" FOREIGN KEY ("path_id") REFERENCES "learnhub"."cms_learning_paths"("path_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_path_assessments" ADD CONSTRAINT "cms_path_assessments_assessment_id_cms_assessments_assessment_id_fk" FOREIGN KEY ("assessment_id") REFERENCES "learnhub"."cms_assessments"("assessment_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_faqs" ADD CONSTRAINT "cms_product_faqs_product_id_cms_products_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "learnhub"."cms_products"("product_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_faqs" ADD CONSTRAINT "cms_product_faqs_faq_id_cms_faqs_faq_id_fk" FOREIGN KEY ("faq_id") REFERENCES "learnhub"."cms_faqs"("faq_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_features" ADD CONSTRAINT "cms_product_features_product_id_cms_products_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "learnhub"."cms_products"("product_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_features" ADD CONSTRAINT "cms_product_features_feature_id_cms_features_feature_id_fk" FOREIGN KEY ("feature_id") REFERENCES "learnhub"."cms_features"("feature_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_modules" ADD CONSTRAINT "cms_product_modules_product_id_cms_products_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "learnhub"."cms_products"("product_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_modules" ADD CONSTRAINT "cms_product_modules_module_id_cms_modules_module_id_fk" FOREIGN KEY ("module_id") REFERENCES "learnhub"."cms_modules"("module_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_paths" ADD CONSTRAINT "cms_product_paths_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_paths" ADD CONSTRAINT "cms_product_paths_product_id_cms_products_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "learnhub"."cms_products"("product_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_paths" ADD CONSTRAINT "cms_product_paths_path_id_cms_learning_paths_path_id_fk" FOREIGN KEY ("path_id") REFERENCES "learnhub"."cms_learning_paths"("path_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_personas" ADD CONSTRAINT "cms_product_personas_product_id_cms_products_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "learnhub"."cms_products"("product_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_personas" ADD CONSTRAINT "cms_product_personas_persona_id_cms_role_personas_persona_id_fk" FOREIGN KEY ("persona_id") REFERENCES "learnhub"."cms_role_personas"("persona_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_topics" ADD CONSTRAINT "cms_product_topics_product_id_cms_products_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "learnhub"."cms_products"("product_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_topics" ADD CONSTRAINT "cms_product_topics_topic_id_cms_topics_topic_id_fk" FOREIGN KEY ("topic_id") REFERENCES "learnhub"."cms_topics"("topic_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_products" ADD CONSTRAINT "cms_products_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_products" ADD CONSTRAINT "cms_products_thumbnail_asset_id_cms_assets_asset_id_fk" FOREIGN KEY ("thumbnail_asset_id") REFERENCES "learnhub"."cms_assets"("asset_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_products" ADD CONSTRAINT "cms_products_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_products" ADD CONSTRAINT "cms_products_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_question_options" ADD CONSTRAINT "cms_question_options_question_id_cms_questions_question_id_fk" FOREIGN KEY ("question_id") REFERENCES "learnhub"."cms_questions"("question_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_questions" ADD CONSTRAINT "cms_questions_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_review_comments" ADD CONSTRAINT "cms_review_comments_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_review_comments" ADD CONSTRAINT "cms_review_comments_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_review_comments" ADD CONSTRAINT "cms_review_comments_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_role_permissions" ADD CONSTRAINT "cms_role_permissions_role_id_cms_roles_role_id_fk" FOREIGN KEY ("role_id") REFERENCES "learnhub"."cms_roles"("role_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_role_personas" ADD CONSTRAINT "cms_role_personas_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_roles" ADD CONSTRAINT "cms_roles_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_skill_categories" ADD CONSTRAINT "cms_skill_categories_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_skills" ADD CONSTRAINT "cms_skills_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_skills" ADD CONSTRAINT "cms_skills_category_id_cms_skill_categories_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "learnhub"."cms_skill_categories"("category_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_topics" ADD CONSTRAINT "cms_topics_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_unit_assessments" ADD CONSTRAINT "cms_unit_assessments_unit_id_cms_learning_units_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "learnhub"."cms_learning_units"("unit_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_unit_assessments" ADD CONSTRAINT "cms_unit_assessments_assessment_id_cms_assessments_assessment_id_fk" FOREIGN KEY ("assessment_id") REFERENCES "learnhub"."cms_assessments"("assessment_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_unit_blocks" ADD CONSTRAINT "cms_unit_blocks_unit_id_cms_learning_units_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "learnhub"."cms_learning_units"("unit_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_unit_blocks" ADD CONSTRAINT "cms_unit_blocks_asset_id_cms_assets_asset_id_fk" FOREIGN KEY ("asset_id") REFERENCES "learnhub"."cms_assets"("asset_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_unit_faqs" ADD CONSTRAINT "cms_unit_faqs_unit_id_cms_learning_units_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "learnhub"."cms_learning_units"("unit_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_unit_faqs" ADD CONSTRAINT "cms_unit_faqs_faq_id_cms_faqs_faq_id_fk" FOREIGN KEY ("faq_id") REFERENCES "learnhub"."cms_faqs"("faq_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_unit_skills" ADD CONSTRAINT "cms_unit_skills_unit_id_cms_learning_units_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "learnhub"."cms_learning_units"("unit_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_unit_skills" ADD CONSTRAINT "cms_unit_skills_skill_id_cms_skills_skill_id_fk" FOREIGN KEY ("skill_id") REFERENCES "learnhub"."cms_skills"("skill_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_unit_topics" ADD CONSTRAINT "cms_unit_topics_unit_id_cms_learning_units_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "learnhub"."cms_learning_units"("unit_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_unit_topics" ADD CONSTRAINT "cms_unit_topics_topic_id_cms_topics_topic_id_fk" FOREIGN KEY ("topic_id") REFERENCES "learnhub"."cms_topics"("topic_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_user_roles" ADD CONSTRAINT "cms_user_roles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_user_roles" ADD CONSTRAINT "cms_user_roles_role_id_cms_roles_role_id_fk" FOREIGN KEY ("role_id") REFERENCES "learnhub"."cms_roles"("role_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_user_roles" ADD CONSTRAINT "cms_user_roles_assigned_by_users_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_workflow_events" ADD CONSTRAINT "cms_workflow_events_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_workflow_events" ADD CONSTRAINT "cms_workflow_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cohort_courses" ADD CONSTRAINT "cohort_courses_cohort_id_cohorts_id_fk" FOREIGN KEY ("cohort_id") REFERENCES "learnhub"."cohorts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cohort_courses" ADD CONSTRAINT "cohort_courses_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "learnhub"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cohort_instructors" ADD CONSTRAINT "cohort_instructors_cohort_id_cohorts_id_fk" FOREIGN KEY ("cohort_id") REFERENCES "learnhub"."cohorts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cohort_instructors" ADD CONSTRAINT "cohort_instructors_instructor_id_users_id_fk" FOREIGN KEY ("instructor_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cohort_members" ADD CONSTRAINT "cohort_members_cohort_id_cohorts_id_fk" FOREIGN KEY ("cohort_id") REFERENCES "learnhub"."cohorts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cohort_members" ADD CONSTRAINT "cohort_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cohorts" ADD CONSTRAINT "cohorts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."course_prerequisites" ADD CONSTRAINT "course_prerequisites_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "learnhub"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."course_prerequisites" ADD CONSTRAINT "course_prerequisites_prerequisite_course_id_courses_id_fk" FOREIGN KEY ("prerequisite_course_id") REFERENCES "learnhub"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."enrollments" ADD CONSTRAINT "enrollments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."enrollments" ADD CONSTRAINT "enrollments_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "learnhub"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."enrollments" ADD CONSTRAINT "enrollments_cohort_id_cohorts_id_fk" FOREIGN KEY ("cohort_id") REFERENCES "learnhub"."cohorts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."lesson_progress" ADD CONSTRAINT "lesson_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."lesson_progress" ADD CONSTRAINT "lesson_progress_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "learnhub"."lessons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."lesson_progress" ADD CONSTRAINT "lesson_progress_module_progress_id_module_progress_id_fk" FOREIGN KEY ("module_progress_id") REFERENCES "learnhub"."module_progress"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."lessons" ADD CONSTRAINT "lessons_module_id_modules_id_fk" FOREIGN KEY ("module_id") REFERENCES "learnhub"."modules"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."module_progress" ADD CONSTRAINT "module_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."module_progress" ADD CONSTRAINT "module_progress_module_id_modules_id_fk" FOREIGN KEY ("module_id") REFERENCES "learnhub"."modules"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."module_progress" ADD CONSTRAINT "module_progress_enrollment_id_enrollments_id_fk" FOREIGN KEY ("enrollment_id") REFERENCES "learnhub"."enrollments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."modules" ADD CONSTRAINT "modules_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "learnhub"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_achievements" ADD CONSTRAINT "user_achievements_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_achievements" ADD CONSTRAINT "user_achievements_achievement_id_achievements_id_fk" FOREIGN KEY ("achievement_id") REFERENCES "learnhub"."achievements"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_sessions" ADD CONSTRAINT "user_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;