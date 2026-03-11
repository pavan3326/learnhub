const { Client } = require('pg');

async function run() {
  const c = new Client({
    host: '34.46.225.176',
    port: 5432,
    user: 'postgres',
    password: 'Sheldon@01',
    database: 'click_analytics'
  });

  await c.connect();

  const statements = [
    // Create issued_certifications table if it doesn't exist
    `CREATE TABLE IF NOT EXISTS learnhub.issued_certifications (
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
    )`,
    // Template columns on cms_certifications (already applied but safe with IF NOT EXISTS)
    `ALTER TABLE learnhub.cms_certifications ADD COLUMN IF NOT EXISTS template_id VARCHAR(50)`,
    `ALTER TABLE learnhub.cms_certifications ADD COLUMN IF NOT EXISTS template_config JSONB`,
  ];

  for (const stmt of statements) {
    try {
      await c.query(stmt);
      console.log('OK:', stmt.substring(0, 80) + '...');
    } catch (err) {
      console.error('FAIL:', stmt.substring(0, 80), '-', err.message);
    }
  }

  await c.end();
  console.log('Migration complete.');
}

run().catch(e => { console.error('Fatal:', e.message); process.exit(1); });
