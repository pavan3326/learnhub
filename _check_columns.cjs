const { Pool } = require('pg');
const p = new Pool({ host: '34.46.225.176', port: 5432, database: 'click_analytics', user: 'postgres', password: 'Sheldon@01' });

async function main() {
  const cols = await p.query("SELECT column_name FROM information_schema.columns WHERE table_schema='learnhub' AND table_name='issued_badges' ORDER BY ordinal_position");
  console.log("=== issued_badges columns ===");
  cols.rows.forEach(r => console.log(r.column_name));
  
  // Also check the error that would happen
  try {
    const test = await p.query("SELECT * FROM learnhub.issued_badges WHERE revoked_at IS NULL LIMIT 1");
    console.log("\nrevoked_at query works:", test.rows.length, "rows");
  } catch (e) {
    console.log("\nrevoked_at query FAILS:", e.message);
  }

  await p.end();
}
main().catch(e => { console.error(e.message); process.exit(1); });
