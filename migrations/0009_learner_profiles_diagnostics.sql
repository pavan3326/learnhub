-- Migration: Learner Profiles & Diagnostic Pre-Tests
-- Adds onboarding profile table and diagnostic results table

-- 82) Learner Profiles
CREATE TABLE IF NOT EXISTS learnhub.learner_profiles (
  profile_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES learnhub.users(id) UNIQUE,
  primary_role VARCHAR(100),
  experience_level VARCHAR(50),
  learning_goals JSONB DEFAULT '[]'::jsonb,
  product_familiarity JSONB DEFAULT '[]'::jsonb,
  style_preferences JSONB DEFAULT '{}'::jsonb,
  weekly_time_hours VARCHAR(20),
  skill_confidence JSONB DEFAULT '{}'::jsonb,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learner_profiles_user ON learnhub.learner_profiles(user_id);

-- 83) Diagnostic Results
CREATE TABLE IF NOT EXISTS learnhub.diagnostic_results (
  result_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES learnhub.users(id),
  product_id UUID NOT NULL REFERENCES learnhub.cms_products(product_id),
  assessment_id UUID REFERENCES learnhub.cms_assessments(assessment_id),
  attempt_id UUID REFERENCES learnhub.assessment_attempts(attempt_id),
  overall_score INTEGER,
  unit_proficiencies JSONB DEFAULT '{}'::jsonb,
  skill_scores JSONB DEFAULT '{}'::jsonb,
  recommended_plan JSONB DEFAULT '[]'::jsonb,
  exemption_threshold INTEGER DEFAULT 80,
  plan_accepted BOOLEAN,
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_diagnostic_results_user_product ON learnhub.diagnostic_results(user_id, product_id);
