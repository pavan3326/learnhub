const { Pool } = require('pg');
const p = new Pool({ host: '34.46.225.176', port: 5432, database: 'click_analytics', user: 'postgres', password: 'Sheldon@01' });

async function main() {
  const cols = await p.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_schema='learnhub' AND table_name='issued_badges' ORDER BY ordinal_position");
  console.log("=== issued_badges ===");
  cols.rows.forEach(r => console.log("  " + r.column_name + " (" + r.data_type + ")"));

  const certCols = await p.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_schema='learnhub' AND table_name='issued_certifications' ORDER BY ordinal_position");
  console.log("\n=== issued_certifications ===");
  certCols.rows.forEach(r => console.log("  " + r.column_name + " (" + r.data_type + ")"));

  // Test hasUserCertification query too
  try {
    await p.query("SELECT * FROM learnhub.issued_certifications WHERE revoked_at IS NULL LIMIT 1");
    console.log("\ncert revoked_at: EXISTS");
  } catch (e) {
    console.log("\ncert revoked_at: MISSING - " + e.message);
  }

  await p.end();
}
main().catch(e => { console.error(e.message); process.exit(1); });
