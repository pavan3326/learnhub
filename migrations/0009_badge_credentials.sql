-- Badge Credentialing System: Add category, tier, track, points, shape, colors, and flags to cms_badges
ALTER TABLE "learnhub"."cms_badges" ADD COLUMN IF NOT EXISTS "category" TEXT;
ALTER TABLE "learnhub"."cms_badges" ADD COLUMN IF NOT EXISTS "tier" TEXT;
ALTER TABLE "learnhub"."cms_badges" ADD COLUMN IF NOT EXISTS "track" TEXT;
ALTER TABLE "learnhub"."cms_badges" ADD COLUMN IF NOT EXISTS "points" INTEGER DEFAULT 0;
ALTER TABLE "learnhub"."cms_badges" ADD COLUMN IF NOT EXISTS "shape" TEXT;
ALTER TABLE "learnhub"."cms_badges" ADD COLUMN IF NOT EXISTS "colors" JSONB;
ALTER TABLE "learnhub"."cms_badges" ADD COLUMN IF NOT EXISTS "is_legendary" BOOLEAN DEFAULT FALSE;
ALTER TABLE "learnhub"."cms_badges" ADD COLUMN IF NOT EXISTS "is_hidden" BOOLEAN DEFAULT FALSE;
