CREATE TABLE "learnhub"."activity_events" (
	"event_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"event_type" varchar(100) NOT NULL,
	"entity_type" varchar(100),
	"entity_id" uuid,
	"entity_name" varchar(500),
	"metadata" jsonb,
	"session_id" varchar(100),
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."audit_logs" (
	"log_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid,
	"actor_id" uuid,
	"actor_name" varchar(255),
	"action" varchar(100) NOT NULL,
	"entity_type" varchar(100),
	"entity_id" uuid,
	"entity_name" varchar(500),
	"details" jsonb,
	"ip_address" varchar(50),
	"user_agent" text,
	"severity" varchar(20) DEFAULT 'info',
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_content_versions" (
	"version_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_type" varchar(50) NOT NULL,
	"entity_id" uuid NOT NULL,
	"version_number" integer NOT NULL,
	"title" varchar(500) NOT NULL,
	"description" text,
	"content_snapshot" jsonb NOT NULL,
	"changes_summary" text,
	"author_id" uuid,
	"author_name" varchar(255),
	"workflow_state" varchar(50),
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_path_progress" (
	"progress_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"path_id" uuid NOT NULL,
	"status" text DEFAULT 'not_started',
	"units_completed" integer DEFAULT 0,
	"total_units" integer DEFAULT 0,
	"progress_percent" integer DEFAULT 0,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"last_accessed_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_unit_prerequisites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unit_id" uuid NOT NULL,
	"prerequisite_unit_id" uuid NOT NULL,
	"is_required" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."cms_unit_progress" (
	"progress_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"unit_id" uuid NOT NULL,
	"status" text DEFAULT 'not_started',
	"progress_percent" integer DEFAULT 0,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"last_accessed_at" timestamp with time zone DEFAULT now(),
	"time_spent_secs" integer DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE "learnhub"."discussion_forums" (
	"forum_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"product_id" uuid,
	"unit_id" uuid,
	"is_active" boolean DEFAULT true,
	"sort_order" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."discussion_replies" (
	"reply_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"parent_reply_id" uuid,
	"content" text NOT NULL,
	"is_accepted_answer" boolean DEFAULT false,
	"upvote_count" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."discussion_threads" (
	"thread_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"forum_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"title" varchar(500) NOT NULL,
	"content" text NOT NULL,
	"is_pinned" boolean DEFAULT false,
	"is_locked" boolean DEFAULT false,
	"view_count" integer DEFAULT 0,
	"reply_count" integer DEFAULT 0,
	"last_reply_at" timestamp with time zone,
	"last_reply_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."email_notifications" (
	"notification_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recipient_id" uuid,
	"recipient_email" varchar(255) NOT NULL,
	"recipient_name" varchar(255),
	"notification_type" text NOT NULL,
	"subject" varchar(500) NOT NULL,
	"body_html" text NOT NULL,
	"body_text" text,
	"status" text DEFAULT 'pending',
	"scheduled_at" timestamp with time zone,
	"sent_at" timestamp with time zone,
	"failed_at" timestamp with time zone,
	"failure_reason" text,
	"retry_count" integer DEFAULT 0,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."issued_badges" (
	"issued_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"badge_id" uuid NOT NULL,
	"issued_at" timestamp with time zone DEFAULT now(),
	"trigger_type" text,
	"trigger_entity_id" uuid,
	"revoked_at" timestamp with time zone,
	"revoked_reason" text
);
--> statement-breakpoint
CREATE TABLE "learnhub"."issued_certifications" (
	"issued_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"cert_id" uuid NOT NULL,
	"issued_at" timestamp with time zone DEFAULT now(),
	"expires_at" timestamp with time zone,
	"certificate_number" varchar(100),
	"trigger_type" text,
	"trigger_entity_id" uuid,
	"revoked_at" timestamp with time zone,
	"revoked_reason" text
);
--> statement-breakpoint
ALTER TABLE "learnhub"."activity_events" ADD CONSTRAINT "activity_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."audit_logs" ADD CONSTRAINT "audit_logs_tenant_id_cms_tenants_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "learnhub"."cms_tenants"("tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."audit_logs" ADD CONSTRAINT "audit_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_content_versions" ADD CONSTRAINT "cms_content_versions_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_path_progress" ADD CONSTRAINT "cms_path_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_path_progress" ADD CONSTRAINT "cms_path_progress_path_id_cms_learning_paths_path_id_fk" FOREIGN KEY ("path_id") REFERENCES "learnhub"."cms_learning_paths"("path_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_unit_prerequisites" ADD CONSTRAINT "cms_unit_prerequisites_unit_id_cms_learning_units_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "learnhub"."cms_learning_units"("unit_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_unit_prerequisites" ADD CONSTRAINT "cms_unit_prerequisites_prerequisite_unit_id_cms_learning_units_unit_id_fk" FOREIGN KEY ("prerequisite_unit_id") REFERENCES "learnhub"."cms_learning_units"("unit_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_unit_progress" ADD CONSTRAINT "cms_unit_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."cms_unit_progress" ADD CONSTRAINT "cms_unit_progress_unit_id_cms_learning_units_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "learnhub"."cms_learning_units"("unit_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."discussion_forums" ADD CONSTRAINT "discussion_forums_product_id_cms_products_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "learnhub"."cms_products"("product_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."discussion_forums" ADD CONSTRAINT "discussion_forums_unit_id_cms_learning_units_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "learnhub"."cms_learning_units"("unit_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."discussion_replies" ADD CONSTRAINT "discussion_replies_thread_id_discussion_threads_thread_id_fk" FOREIGN KEY ("thread_id") REFERENCES "learnhub"."discussion_threads"("thread_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."discussion_replies" ADD CONSTRAINT "discussion_replies_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."discussion_threads" ADD CONSTRAINT "discussion_threads_forum_id_discussion_forums_forum_id_fk" FOREIGN KEY ("forum_id") REFERENCES "learnhub"."discussion_forums"("forum_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."discussion_threads" ADD CONSTRAINT "discussion_threads_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."discussion_threads" ADD CONSTRAINT "discussion_threads_last_reply_by_id_users_id_fk" FOREIGN KEY ("last_reply_by_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."email_notifications" ADD CONSTRAINT "email_notifications_recipient_id_users_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."issued_badges" ADD CONSTRAINT "issued_badges_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."issued_badges" ADD CONSTRAINT "issued_badges_badge_id_cms_badges_badge_id_fk" FOREIGN KEY ("badge_id") REFERENCES "learnhub"."cms_badges"("badge_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."issued_certifications" ADD CONSTRAINT "issued_certifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."issued_certifications" ADD CONSTRAINT "issued_certifications_cert_id_cms_certifications_cert_id_fk" FOREIGN KEY ("cert_id") REFERENCES "learnhub"."cms_certifications"("cert_id") ON DELETE no action ON UPDATE no action;