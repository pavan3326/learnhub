const { Pool } = require('pg');
const p = new Pool({ host: '34.46.225.176', port: 5432, database: 'click_analytics', user: 'postgres', password: 'Sheldon@01' });

async function main() {
  // Check if issueBadge insert pattern works (insert then returning)
  // Drizzle inserts into: user_id, badge_id, trigger_type, trigger_entity_id
  // And expects issued_id as PK with default gen_random_uuid()
  
  // Check what the PK constraint is
  const pk = await p.query(`
    SELECT c.column_name, tc.constraint_type
    FROM information_schema.table_constraints tc
    JOIN information_schema.constraint_column_usage c ON c.constraint_name = tc.constraint_name AND c.table_schema = tc.table_schema
    WHERE tc.table_schema = 'learnhub' AND tc.table_name = 'issued_badges' AND tc.constraint_type = 'PRIMARY KEY'
  `);
  console.log("=== PRIMARY KEY ===");
  pk.rows.forEach(r => console.log(r.column_name + " (" + r.constraint_type + ")"));

  // Check issued_id column default
  const col = await p.query("SELECT column_name, column_default FROM information_schema.columns WHERE table_schema='learnhub' AND table_name='issued_badges' AND column_name IN ('issued_id', 'issued_badge_id')");
  console.log("\n=== KEY COLUMNS ===");
  col.rows.forEach(r => console.log(r.column_name + " default=" + r.column_default));

  // Test an actual insert + returning like Drizzle does
  try {
    const testResult = await p.query(`
      INSERT INTO learnhub.issued_badges (user_id, badge_id, trigger_type, trigger_entity_id)
      VALUES ('52d4007c-266e-4931-ae69-520e6f72cce5', (SELECT badge_id FROM learnhub.cms_badges LIMIT 1), 'test', null)
      RETURNING issued_id, user_id, badge_id, trigger_type
    `);
    console.log("\nTest insert WORKS:", JSON.stringify(testResult.rows[0]));
    // Clean up
    if (testResult.rows[0]) {
      await p.query("DELETE FROM learnhub.issued_badges WHERE trigger_type = 'test'");
      console.log("Test row cleaned up");
    }
  } catch (e) {
    console.log("\nTest insert FAILS:", e.message);
  }

  await p.end();
}
main().catch(e => { console.error(e.message); process.exit(1); });
