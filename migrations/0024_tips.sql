-- Tips: universal micro-learning tips authored by CMS
CREATE TABLE IF NOT EXISTS learnhub.cms_tips (
  tip_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES learnhub.cms_tenants(tenant_id),
  title VARCHAR(300) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(100),
  tags JSONB DEFAULT '[]',
  status TEXT DEFAULT 'draft',
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tip interactions: track learner engagement with tips
CREATE TABLE IF NOT EXISTS learnhub.tip_interactions (
  interaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES learnhub.users(id),
  tip_id UUID NOT NULL REFERENCES learnhub.cms_tips(tip_id),
  action VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_cms_tips_status ON learnhub.cms_tips(status);
CREATE INDEX IF NOT EXISTS idx_tip_interactions_user ON learnhub.tip_interactions(user_id);
CREATE INDEX IF NOT EXISTS idx_tip_interactions_tip ON learnhub.tip_interactions(tip_id);
CREATE INDEX IF NOT EXISTS idx_tip_interactions_user_tip ON learnhub.tip_interactions(user_id, tip_id);
