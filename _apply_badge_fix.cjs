const { Pool } = require('pg');
const fs = require('fs');
const p = new Pool({ host: '34.46.225.176', port: 5432, database: 'click_analytics', user: 'postgres', password: 'Sheldon@01' });

async function main() {
  // Apply the migration
  const sql = fs.readFileSync('migrations/0026_fix_issued_badges_columns.sql', 'utf8');
  await p.query(sql);
  console.log("Migration applied: 0026_fix_issued_badges_columns.sql");

  // Verify the columns now exist
  const cols = await p.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_schema='learnhub' AND table_name='issued_badges' ORDER BY ordinal_position");
  console.log("\n=== issued_badges columns (after fix) ===");
  cols.rows.forEach(r => console.log("  " + r.column_name + " (" + r.data_type + ")"));

  // Test the hasUserBadge query pattern
  try {
    const test = await p.query("SELECT * FROM learnhub.issued_badges WHERE revoked_at IS NULL LIMIT 1");
    console.log("\nhasUserBadge query now WORKS (" + test.rows.length + " rows)");
  } catch (e) {
    console.log("\nhasUserBadge query still FAILS: " + e.message);
  }

  await p.end();
}
main().catch(e => { console.error(e.message); process.exit(1); });
