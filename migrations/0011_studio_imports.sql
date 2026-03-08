CREATE TABLE IF NOT EXISTS learnhub.cms_studio_imports (
  import_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID REFERENCES learnhub.cms_tenants(tenant_id),
  studio_project_id   VARCHAR(255) NOT NULL,
  studio_project_title TEXT,
  studio_version  INTEGER DEFAULT 1,
  product_id      UUID NOT NULL REFERENCES learnhub.cms_products(product_id),
  module_id       UUID NOT NULL REFERENCES learnhub.cms_modules(module_id),
  unit_id         UUID REFERENCES learnhub.cms_learning_units(unit_id),
  assessment_id   UUID REFERENCES learnhub.cms_assessments(assessment_id),
  badge_id        UUID REFERENCES learnhub.cms_badges(badge_id),
  scorm_package_id UUID REFERENCES learnhub.scorm_packages(package_id),
  import_status   TEXT DEFAULT 'completed',
  import_metadata JSONB DEFAULT '{}',
  imported_by     UUID REFERENCES learnhub.users(id),
  imported_at     TIMESTAMPTZ DEFAULT NOW(),
  last_synced_at  TIMESTAMPTZ
);

CREATE INDEX idx_studio_imports_project ON learnhub.cms_studio_imports(studio_project_id);
CREATE INDEX idx_studio_imports_unit    ON learnhub.cms_studio_imports(unit_id);
CREATE INDEX idx_studio_imports_product ON learnhub.cms_studio_imports(product_id);
