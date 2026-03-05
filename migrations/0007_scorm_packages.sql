-- SCORM Packages table - stores processed SCORM zip metadata
CREATE TABLE IF NOT EXISTS learnhub.scorm_packages (
  package_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID NOT NULL REFERENCES learnhub.cms_assets(asset_id),
  title TEXT,
  description TEXT,
  scorm_version TEXT DEFAULT '1.2',
  launch_url TEXT NOT NULL,
  extracted_path TEXT NOT NULL,
  manifest_data JSONB DEFAULT '{}',
  total_slides INTEGER,
  estimated_duration_mins INTEGER,
  processed_by UUID REFERENCES learnhub.users(id),
  status TEXT DEFAULT 'processing',
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- SCORM Runtime Data table - per-learner CMI data for SCORM sessions
CREATE TABLE IF NOT EXISTS learnhub.scorm_runtime_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES learnhub.users(id),
  unit_id UUID NOT NULL REFERENCES learnhub.cms_learning_units(unit_id),
  package_id UUID NOT NULL REFERENCES learnhub.scorm_packages(package_id),
  lesson_status TEXT DEFAULT 'not attempted',
  lesson_location TEXT,
  score_raw INTEGER,
  score_max INTEGER DEFAULT 100,
  score_min INTEGER DEFAULT 0,
  total_time TEXT DEFAULT '0000:00:00',
  session_time TEXT,
  suspend_data TEXT,
  cmi_data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_scorm_packages_asset_id ON learnhub.scorm_packages(asset_id);
CREATE INDEX IF NOT EXISTS idx_scorm_runtime_user_unit ON learnhub.scorm_runtime_data(user_id, unit_id);
CREATE INDEX IF NOT EXISTS idx_scorm_runtime_package ON learnhub.scorm_runtime_data(package_id);

-- Unique constraint: one runtime data record per user+unit+package combination
CREATE UNIQUE INDEX IF NOT EXISTS idx_scorm_runtime_unique 
  ON learnhub.scorm_runtime_data(user_id, unit_id, package_id);
