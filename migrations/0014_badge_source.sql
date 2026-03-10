-- Add source column to cms_badges to track how the badge was created
ALTER TABLE "learnhub"."cms_badges" ADD COLUMN IF NOT EXISTS "source" text DEFAULT 'manual';

-- Backfill: set existing badges with category 'learning_path' to 'ai' source
UPDATE "learnhub"."cms_badges" SET "source" = 'ai' WHERE "category" = 'learning_path' AND ("source" IS NULL OR "source" = 'manual');
