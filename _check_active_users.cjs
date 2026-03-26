const { Pool } = require('pg');
const pool = new Pool({
  host: "34.46.225.176",
  database: "click_analytics",
  user: "postgres",
  password: "Sheldon@01",
  options: "-c search_path=learnhub,public"
});

async function main() {
  // Check active sessions
  const sessions = await pool.query(`SELECT COUNT(*) as cnt FROM session WHERE expire > NOW()`);
  console.log('Active sessions (not expired):', sessions.rows[0].cnt);

  // Check users who logged in within the last 24 hours
  const recent = await pool.query(`
    SELECT id, username, name, role, last_login_at
    FROM users
    WHERE last_login_at > NOW() - INTERVAL '24 hours'
    ORDER BY last_login_at DESC
  `);
  console.log('\nUsers active in last 24 hours:', recent.rows.length);
  recent.rows.forEach(u => {
    console.log(`  ${u.name} (${u.role}, ${u.username}) - last login: ${u.last_login_at}`);
  });

  // Check recent activity logs
  try {
    const activity = await pool.query(`
      SELECT al.user_id, u.name, u.role, al.action, al.created_at
      FROM audit_log al
      JOIN users u ON u.id = al.user_id
      WHERE al.created_at > NOW() - INTERVAL '1 hour'
      ORDER BY al.created_at DESC
      LIMIT 20
    `);
    console.log('\nActivity in last 1 hour:', activity.rows.length, 'events');
    activity.rows.forEach(a => {
      console.log(`  ${a.name} (${a.role}) - ${a.action} at ${a.created_at}`);
    });
  } catch(e) {
    console.log('\nCould not query activity logs:', e.message);
  }

  await pool.end();
}

main().catch(e => { console.error(e.message); pool.end(); });
