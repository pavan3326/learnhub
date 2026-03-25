-- Add question pool size to assessments (serve N random questions per attempt instead of all)
ALTER TABLE learnhub.cms_assessments ADD COLUMN IF NOT EXISTS question_pool_size INTEGER;

-- Store the exact set of question IDs served for each attempt (enables consistent re-display and fair grading)
ALTER TABLE learnhub.assessment_attempts ADD COLUMN IF NOT EXISTS question_snapshot JSONB;
