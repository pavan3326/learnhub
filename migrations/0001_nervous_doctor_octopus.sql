CREATE TABLE "learnhub"."assessment_attempts" (
	"attempt_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"assessment_id" uuid NOT NULL,
	"attempt_number" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'in_progress',
	"answers" jsonb DEFAULT '{}'::jsonb,
	"score" integer,
	"max_score" integer,
	"percent_score" integer,
	"passed" boolean,
	"started_at" timestamp with time zone DEFAULT now(),
	"submitted_at" timestamp with time zone,
	"time_spent_secs" integer
);
--> statement-breakpoint
ALTER TABLE "learnhub"."assessment_attempts" ADD CONSTRAINT "assessment_attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."assessment_attempts" ADD CONSTRAINT "assessment_attempts_assessment_id_cms_assessments_assessment_id_fk" FOREIGN KEY ("assessment_id") REFERENCES "learnhub"."cms_assessments"("assessment_id") ON DELETE no action ON UPDATE no action;