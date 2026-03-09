-- Platform settings table for admin-configurable system settings
CREATE TABLE IF NOT EXISTS learnhub.platform_settings (
  key VARCHAR(100) PRIMARY KEY,
  value TEXT NOT NULL,
  updated_by UUID,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed default session management settings
INSERT INTO learnhub.platform_settings (key, value) VALUES
  ('session.idle_timeout_minutes', '30'),
  ('session.absolute_timeout_hours', '12'),
  ('session.concurrent_sessions', 'true'),
  ('session.max_concurrent', '3'),
  ('session.warning_before_minutes', '5')
ON CONFLICT (key) DO NOTHING;
