-- Configurable Questionnaire Builder
-- Supports two types: 'onboarding' (post-login) and 'enrollment' (product-specific)

CREATE TABLE IF NOT EXISTS learnhub.cms_questionnaires (
  questionnaire_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES learnhub.cms_tenants(tenant_id),
  questionnaire_type VARCHAR(50) NOT NULL DEFAULT 'onboarding', -- 'onboarding' | 'enrollment'
  product_id UUID REFERENCES learnhub.cms_products(product_id), -- NULL for onboarding, set for enrollment
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'draft', -- 'draft' | 'published' | 'archived'
  version_no INTEGER NOT NULL DEFAULT 1,
  created_by UUID REFERENCES learnhub.users(id),
  updated_by UUID REFERENCES learnhub.users(id),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS learnhub.cms_questionnaire_steps (
  step_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  questionnaire_id UUID NOT NULL REFERENCES learnhub.cms_questionnaires(questionnaire_id) ON DELETE CASCADE,
  title VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50), -- lucide icon name
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS learnhub.cms_questionnaire_questions (
  question_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  step_id UUID NOT NULL REFERENCES learnhub.cms_questionnaire_steps(step_id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  help_text TEXT,
  question_type VARCHAR(50) NOT NULL, -- 'single_select' | 'multi_select' | 'slider' | 'slider_group' | 'number_slider'
  is_required BOOLEAN DEFAULT false,
  order_index INTEGER NOT NULL DEFAULT 0,
  config JSONB DEFAULT '{}', -- type-specific: slider min/max/step/labels, etc.
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS learnhub.cms_questionnaire_options (
  option_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES learnhub.cms_questionnaire_questions(question_id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  value VARCHAR(255) NOT NULL,
  description TEXT,
  order_index INTEGER NOT NULL DEFAULT 0
);

-- Learner responses (one per user per questionnaire)
CREATE TABLE IF NOT EXISTS learnhub.questionnaire_responses (
  response_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  questionnaire_id UUID NOT NULL REFERENCES learnhub.cms_questionnaires(questionnaire_id),
  user_id UUID NOT NULL REFERENCES learnhub.users(id),
  product_id UUID REFERENCES learnhub.cms_products(product_id), -- for enrollment questionnaires
  answers JSONB NOT NULL DEFAULT '{}', -- { questionId: answer }
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Unique constraint: one response per user per questionnaire (per product for enrollment)
CREATE UNIQUE INDEX IF NOT EXISTS idx_questionnaire_responses_unique 
  ON learnhub.questionnaire_responses(questionnaire_id, user_id, COALESCE(product_id, '00000000-0000-0000-0000-000000000000'));

-- Indexes
CREATE INDEX IF NOT EXISTS idx_questionnaires_type ON learnhub.cms_questionnaires(questionnaire_type);
CREATE INDEX IF NOT EXISTS idx_questionnaires_status ON learnhub.cms_questionnaires(status);
CREATE INDEX IF NOT EXISTS idx_questionnaires_product ON learnhub.cms_questionnaires(product_id);
CREATE INDEX IF NOT EXISTS idx_questionnaire_steps_qid ON learnhub.cms_questionnaire_steps(questionnaire_id);
CREATE INDEX IF NOT EXISTS idx_questionnaire_questions_sid ON learnhub.cms_questionnaire_questions(step_id);
CREATE INDEX IF NOT EXISTS idx_questionnaire_options_qid ON learnhub.cms_questionnaire_options(question_id);
CREATE INDEX IF NOT EXISTS idx_questionnaire_responses_user ON learnhub.questionnaire_responses(user_id);
CREATE INDEX IF NOT EXISTS idx_questionnaire_responses_qnr ON learnhub.questionnaire_responses(questionnaire_id);
