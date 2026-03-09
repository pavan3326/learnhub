-- Feedback & Survey System Migration
-- Unit feedback, course completion surveys, instructor feedback, platform NPS

CREATE TABLE IF NOT EXISTS "learnhub"."unit_feedback" (
  "feedback_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "learnhub"."users"("id"),
  "unit_id" uuid NOT NULL REFERENCES "learnhub"."cms_learning_units"("unit_id"),
  "sentiment" text NOT NULL CHECK ("sentiment" IN ('positive', 'negative')),
  "tags" jsonb DEFAULT '[]'::jsonb,
  "comment" text,
  "created_at" timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "learnhub"."course_completion_surveys" (
  "survey_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "learnhub"."users"("id"),
  "product_id" uuid NOT NULL REFERENCES "learnhub"."cms_products"("product_id"),
  "overall_rating" integer NOT NULL CHECK ("overall_rating" BETWEEN 1 AND 5),
  "relevance_rating" integer NOT NULL CHECK ("relevance_rating" BETWEEN 1 AND 5),
  "difficulty_rating" integer NOT NULL CHECK ("difficulty_rating" BETWEEN 1 AND 5),
  "nps_score" integer CHECK ("nps_score" BETWEEN 0 AND 10),
  "can_apply_in_role" integer CHECK ("can_apply_in_role" BETWEEN 1 AND 5),
  "most_valuable" text,
  "improvements" text,
  "created_at" timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "learnhub"."instructor_feedback" (
  "feedback_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "learnhub"."users"("id"),
  "instructor_id" uuid NOT NULL REFERENCES "learnhub"."users"("id"),
  "cohort_id" uuid NOT NULL REFERENCES "learnhub"."cohorts"("id"),
  "knowledge_rating" integer NOT NULL CHECK ("knowledge_rating" BETWEEN 1 AND 5),
  "pace_rating" integer NOT NULL CHECK ("pace_rating" BETWEEN 1 AND 5),
  "engagement_rating" integer NOT NULL CHECK ("engagement_rating" BETWEEN 1 AND 5),
  "would_recommend" boolean,
  "comment" text,
  "created_at" timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "learnhub"."platform_nps" (
  "nps_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "learnhub"."users"("id"),
  "score" integer NOT NULL CHECK ("score" BETWEEN 0 AND 10),
  "reason" text,
  "created_at" timestamptz DEFAULT now()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS "idx_unit_feedback_unit" ON "learnhub"."unit_feedback"("unit_id");
CREATE INDEX IF NOT EXISTS "idx_unit_feedback_user" ON "learnhub"."unit_feedback"("user_id");
CREATE INDEX IF NOT EXISTS "idx_course_surveys_product" ON "learnhub"."course_completion_surveys"("product_id");
CREATE INDEX IF NOT EXISTS "idx_course_surveys_user" ON "learnhub"."course_completion_surveys"("user_id");
CREATE INDEX IF NOT EXISTS "idx_instructor_feedback_instructor" ON "learnhub"."instructor_feedback"("instructor_id");
CREATE INDEX IF NOT EXISTS "idx_instructor_feedback_cohort" ON "learnhub"."instructor_feedback"("cohort_id");
CREATE INDEX IF NOT EXISTS "idx_platform_nps_user" ON "learnhub"."platform_nps"("user_id");
CREATE INDEX IF NOT EXISTS "idx_platform_nps_created" ON "learnhub"."platform_nps"("created_at");

-- Unique constraints to prevent duplicate feedback
CREATE UNIQUE INDEX IF NOT EXISTS "idx_unit_feedback_unique" ON "learnhub"."unit_feedback"("user_id", "unit_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_course_survey_unique" ON "learnhub"."course_completion_surveys"("user_id", "product_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_instructor_feedback_unique" ON "learnhub"."instructor_feedback"("user_id", "instructor_id", "cohort_id");
