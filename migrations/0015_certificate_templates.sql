-- Certificate template system: predefined templates with customizable config
ALTER TABLE learnhub.cms_certifications ADD COLUMN IF NOT EXISTS template_id VARCHAR(50);
ALTER TABLE learnhub.cms_certifications ADD COLUMN IF NOT EXISTS template_config JSONB;

-- Create issued_certifications table (tracks earned certifications per learner)
CREATE TABLE IF NOT EXISTS learnhub.issued_certifications (
  issued_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES learnhub.users(id),
  cert_id UUID NOT NULL REFERENCES learnhub.cms_certifications(cert_id),
  issued_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  certificate_number VARCHAR(100),
  trigger_type TEXT,
  trigger_entity_id UUID,
  revoked_at TIMESTAMPTZ,
  revoked_reason TEXT,
  pdf_url TEXT,
  png_thumb_url TEXT,
  pdf_hash VARCHAR(64)
);
