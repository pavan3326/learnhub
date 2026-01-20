CREATE TABLE "learnhub"."certificate_assets" (
	"asset_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"certificate_id" uuid NOT NULL,
	"file_type" varchar(50) DEFAULT 'pdf',
	"file_path" text NOT NULL,
	"file_url" text,
	"file_size_bytes" integer,
	"verification_url" text,
	"generated_at" timestamp with time zone DEFAULT now(),
	"expires_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_product_enrollments" (
	"enrollment_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"status" text DEFAULT 'not_started',
	"progress" integer DEFAULT 0,
	"enrolled_at" timestamp with time zone DEFAULT now(),
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"due_date" date,
	"last_accessed_at" timestamp with time zone,
	"score" integer,
	"assigned_by" uuid,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."course_reviews" (
	"review_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"course_id" uuid,
	"product_id" uuid,
	"rating" integer NOT NULL,
	"title" varchar(255),
	"review_text" text,
	"is_verified_completion" boolean DEFAULT false,
	"helpful_count" integer DEFAULT 0,
	"is_approved" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."learner_notes" (
	"note_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"lesson_id" uuid,
	"unit_id" uuid,
	"note_type" text DEFAULT 'note',
	"content" text NOT NULL,
	"highlight_text" text,
	"highlight_color" varchar(50) DEFAULT 'yellow',
	"position" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."learning_calendar_events" (
	"event_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"event_type" text DEFAULT 'deadline',
	"course_id" uuid,
	"enrollment_id" uuid,
	"event_date" timestamp with time zone NOT NULL,
	"is_completed" boolean DEFAULT false,
	"reminder_sent" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."learning_path_subscriptions" (
	"subscription_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"path_id" uuid NOT NULL,
	"status" text DEFAULT 'active',
	"progress" integer DEFAULT 0,
	"started_at" timestamp with time zone DEFAULT now(),
	"completed_at" timestamp with time zone,
	"last_accessed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."simulation_attempts" (
	"attempt_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"simulation_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"status" text DEFAULT 'in_progress',
	"current_step_id" uuid,
	"score" integer DEFAULT 0,
	"max_score" integer DEFAULT 0,
	"percentage_score" integer DEFAULT 0,
	"passed" boolean DEFAULT false,
	"total_time_seconds" integer DEFAULT 0,
	"steps_completed" integer DEFAULT 0,
	"steps_total" integer DEFAULT 0,
	"incorrect_clicks" integer DEFAULT 0,
	"hints_used" integer DEFAULT 0,
	"started_at" timestamp with time zone DEFAULT now(),
	"completed_at" timestamp with time zone,
	"last_activity_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."simulation_hotspots" (
	"hotspot_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"step_id" uuid NOT NULL,
	"hotspot_type" text DEFAULT 'click',
	"label" varchar(255),
	"x_percent" integer NOT NULL,
	"y_percent" integer NOT NULL,
	"width_percent" integer DEFAULT 10 NOT NULL,
	"height_percent" integer DEFAULT 5 NOT NULL,
	"is_correct" boolean DEFAULT true,
	"is_required" boolean DEFAULT true,
	"expected_value" text,
	"feedback_correct" text,
	"feedback_incorrect" text,
	"next_step_id" uuid,
	"drop_target_id" uuid,
	"order_index" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."simulation_step_results" (
	"result_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"attempt_id" uuid NOT NULL,
	"step_id" uuid NOT NULL,
	"hotspot_id" uuid,
	"is_correct" boolean DEFAULT false,
	"attempts_on_step" integer DEFAULT 1,
	"time_spent_seconds" integer DEFAULT 0,
	"click_x" integer,
	"click_y" integer,
	"input_value" text,
	"hint_used" boolean DEFAULT false,
	"points_earned" integer DEFAULT 0,
	"completed_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."simulation_steps" (
	"step_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"simulation_id" uuid NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"title" varchar(255) NOT NULL,
	"instructions" text,
	"screenshot_url" text,
	"screenshot_width" integer,
	"screenshot_height" integer,
	"hint_text" text,
	"success_message" text DEFAULT 'Correct!',
	"failure_message" text DEFAULT 'Try again',
	"max_attempts" integer DEFAULT 3,
	"time_limit" integer,
	"points_value" integer DEFAULT 10,
	"is_branching" boolean DEFAULT false,
	"next_step_id" uuid,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."simulation_unit_links" (
	"link_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"simulation_id" uuid NOT NULL,
	"unit_id" uuid,
	"lesson_id" uuid,
	"order_index" integer DEFAULT 0,
	"is_mandatory" boolean DEFAULT true,
	"is_assessment" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."simulations" (
	"simulation_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"category" varchar(100),
	"thumbnail_url" text,
	"status" text DEFAULT 'draft',
	"difficulty_level" varchar(50) DEFAULT 'beginner',
	"estimated_minutes" integer DEFAULT 10,
	"passing_score" integer DEFAULT 80,
	"max_attempts" integer,
	"allow_retry" boolean DEFAULT true,
	"show_hints" boolean DEFAULT true,
	"show_feedback" boolean DEFAULT true,
	"shuffle_steps" boolean DEFAULT false,
	"points_reward" integer DEFAULT 50,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."user_points" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"total_points" integer DEFAULT 0,
	"level" integer DEFAULT 1,
	"current_streak" integer DEFAULT 0,
	"longest_streak" integer DEFAULT 0,
	"last_activity_date" timestamp with time zone,
	"courses_completed" integer DEFAULT 0,
	"lessons_completed" integer DEFAULT 0,
	"badges_earned" integer DEFAULT 0,
	"total_time_spent_mins" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "user_points_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."user_wishlists" (
	"wishlist_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"item_type" varchar(50) NOT NULL,
	"course_id" uuid,
	"product_id" uuid,
	"path_id" uuid,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "learnhub"."certificate_assets" ADD CONSTRAINT "certificate_assets_certificate_id_certificates_id_fk" FOREIGN KEY ("certificate_id") REFERENCES "learnhub"."certificates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_enrollments" ADD CONSTRAINT "cms_product_enrollments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_enrollments" ADD CONSTRAINT "cms_product_enrollments_product_id_cms_products_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "learnhub"."cms_products"("product_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_product_enrollments" ADD CONSTRAINT "cms_product_enrollments_assigned_by_users_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."course_reviews" ADD CONSTRAINT "course_reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."course_reviews" ADD CONSTRAINT "course_reviews_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "learnhub"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."course_reviews" ADD CONSTRAINT "course_reviews_product_id_cms_products_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "learnhub"."cms_products"("product_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."learner_notes" ADD CONSTRAINT "learner_notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."learner_notes" ADD CONSTRAINT "learner_notes_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "learnhub"."lessons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."learner_notes" ADD CONSTRAINT "learner_notes_unit_id_cms_learning_units_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "learnhub"."cms_learning_units"("unit_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."learning_calendar_events" ADD CONSTRAINT "learning_calendar_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."learning_calendar_events" ADD CONSTRAINT "learning_calendar_events_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "learnhub"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."learning_calendar_events" ADD CONSTRAINT "learning_calendar_events_enrollment_id_enrollments_id_fk" FOREIGN KEY ("enrollment_id") REFERENCES "learnhub"."enrollments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."learning_path_subscriptions" ADD CONSTRAINT "learning_path_subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."learning_path_subscriptions" ADD CONSTRAINT "learning_path_subscriptions_path_id_cms_learning_paths_path_id_fk" FOREIGN KEY ("path_id") REFERENCES "learnhub"."cms_learning_paths"("path_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."simulation_attempts" ADD CONSTRAINT "simulation_attempts_simulation_id_simulations_simulation_id_fk" FOREIGN KEY ("simulation_id") REFERENCES "learnhub"."simulations"("simulation_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."simulation_attempts" ADD CONSTRAINT "simulation_attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."simulation_hotspots" ADD CONSTRAINT "simulation_hotspots_step_id_simulation_steps_step_id_fk" FOREIGN KEY ("step_id") REFERENCES "learnhub"."simulation_steps"("step_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."simulation_step_results" ADD CONSTRAINT "simulation_step_results_attempt_id_simulation_attempts_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "learnhub"."simulation_attempts"("attempt_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."simulation_step_results" ADD CONSTRAINT "simulation_step_results_step_id_simulation_steps_step_id_fk" FOREIGN KEY ("step_id") REFERENCES "learnhub"."simulation_steps"("step_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."simulation_step_results" ADD CONSTRAINT "simulation_step_results_hotspot_id_simulation_hotspots_hotspot_id_fk" FOREIGN KEY ("hotspot_id") REFERENCES "learnhub"."simulation_hotspots"("hotspot_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."simulation_steps" ADD CONSTRAINT "simulation_steps_simulation_id_simulations_simulation_id_fk" FOREIGN KEY ("simulation_id") REFERENCES "learnhub"."simulations"("simulation_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."simulation_unit_links" ADD CONSTRAINT "simulation_unit_links_simulation_id_simulations_simulation_id_fk" FOREIGN KEY ("simulation_id") REFERENCES "learnhub"."simulations"("simulation_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."simulation_unit_links" ADD CONSTRAINT "simulation_unit_links_unit_id_cms_learning_units_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "learnhub"."cms_learning_units"("unit_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."simulation_unit_links" ADD CONSTRAINT "simulation_unit_links_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "learnhub"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."simulations" ADD CONSTRAINT "simulations_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_points" ADD CONSTRAINT "user_points_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_wishlists" ADD CONSTRAINT "user_wishlists_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_wishlists" ADD CONSTRAINT "user_wishlists_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "learnhub"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_wishlists" ADD CONSTRAINT "user_wishlists_product_id_cms_products_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "learnhub"."cms_products"("product_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_wishlists" ADD CONSTRAINT "user_wishlists_path_id_cms_learning_paths_path_id_fk" FOREIGN KEY ("path_id") REFERENCES "learnhub"."cms_learning_paths"("path_id") ON DELETE no action ON UPDATE no action;