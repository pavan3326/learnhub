-- Fix issued_badges table: add missing columns that Drizzle schema expects
-- These columns are present in issued_certifications but were missing from issued_badges
-- This caused hasUserBadge() to throw "column revoked_at does not exist", breaking real-time badge awarding

ALTER TABLE "learnhub"."issued_badges" ADD COLUMN IF NOT EXISTS "trigger_entity_id" uuid;
ALTER TABLE "learnhub"."issued_badges" ADD COLUMN IF NOT EXISTS "revoked_at" timestamp with time zone;
ALTER TABLE "learnhub"."issued_badges" ADD COLUMN IF NOT EXISTS "revoked_reason" text;
