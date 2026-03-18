const { Pool } = require("pg");
const pool = new Pool({
  host: "34.46.225.176",
  database: "click_analytics",
  user: "postgres",
  password: "Sheldon@01",
});

async function main() {
  // Check session table schema
  const schema = await pool.query(
    "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'session' ORDER BY ordinal_position"
  );
  console.log("Session table columns:", schema.rows);

  // Check how many sessions exist
  const count = await pool.query("SELECT schemaname, tablename FROM pg_tables WHERE tablename = 'session'");
  console.log("Session table location:", count.rows);

  // Try with explicit schema
  for (const row of count.rows) {
    const c = await pool.query(`SELECT COUNT(*) FROM "${row.schemaname}"."session"`);
    console.log(`  ${row.schemaname}.session count:`, c.rows[0].count);
    // Sample
    const sample = await pool.query(`SELECT sid, expire, LEFT(sess::text, 300) as sess_preview FROM "${row.schemaname}"."session" ORDER BY expire DESC LIMIT 3`);
    sample.rows.forEach(r => console.log("  ", r));
  }

  // Check user_sessions table
  const us = await pool.query("SELECT COUNT(*) FROM learnhub.user_sessions");
  console.log("\nuser_sessions count:", us.rows[0].count);

  await pool.end();
}

main().catch(e => { console.error(e); pool.end(); });
