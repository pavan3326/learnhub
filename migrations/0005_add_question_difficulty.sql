-- Add difficulty column to cms_questions
ALTER TABLE "learnhub"."cms_questions" ADD COLUMN IF NOT EXISTS "difficulty" text;
