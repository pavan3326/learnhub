const { Pool } = require('pg');
const pool = new Pool({
  host: "34.46.225.176",
  database: "click_analytics",
  user: "postgres",
  password: "Sheldon@01",
  options: "-c search_path=learnhub,public"
});

async function main() {
  const now = new Date();
  const fifteenMinAgo = now.getTime() - 15 * 60 * 1000;
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 1000).toISOString();

  console.log("=== LANDING PAGE: /api/public/stats ===");
  console.log("(What the public landing page shows)\n");

  // 1. activeNow — Landing uses user_sessions table, checks createdAt >= 15 min ago
  const landingActiveNow = await pool.query(
    `SELECT COUNT(*) as cnt FROM user_sessions WHERE created_at >= $1`,
    [new Date(fifteenMinAgo)]
  );
  console.log("activeNow (from user_sessions, createdAt >= 15min ago):", landingActiveNow.rows[0].cnt);

  // 2. activeLastMonth — Landing uses users.last_login_at >= 30 days ago
  const landingThisMonth = await pool.query(
    `SELECT COUNT(*) as cnt FROM users WHERE last_login_at >= $1`,
    [thirtyDaysAgo]
  );
  console.log("activeLastMonth (users with last_login_at >= 30d ago):", landingThisMonth.rows[0].cnt);

  // Let's see the actual user_sessions table
  const userSessionsCount = await pool.query(`SELECT COUNT(*) as cnt FROM user_sessions`);
  console.log("\nTotal rows in user_sessions:", userSessionsCount.rows[0].cnt);

  const userSessionsSample = await pool.query(
    `SELECT id, user_id, created_at FROM user_sessions ORDER BY created_at DESC LIMIT 5`
  );
  console.log("Latest user_sessions:");
  userSessionsSample.rows.forEach(r => console.log(`  ${r.user_id} - created: ${r.created_at}`));

  console.log("\n=== ADMIN PULSE: /api/admin/pulse-stats ===");
  console.log("(What the admin dashboard Pulse cards show)\n");

  // 1. activeNow — Pulse uses learnhub.session (connect-pg-simple), checks lastActivity in sess JSON
  const pulseActiveNow = await pool.query(
    `SELECT COUNT(DISTINCT (sess->>'userId')) as count
     FROM session
     WHERE expire > NOW()
       AND (sess->>'lastActivity')::bigint >= $1`,
    [fifteenMinAgo]
  );
  console.log("activeNow (from session table, lastActivity >= 15min):", pulseActiveNow.rows[0].count);

  // Let's also check ALL non-expired sessions
  const allActiveSessions = await pool.query(
    `SELECT sess->>'userId' as user_id, sess->>'lastActivity' as last_activity, expire
     FROM session WHERE expire > NOW()`
  );
  console.log("\nAll non-expired sessions:");
  for (const s of allActiveSessions.rows) {
    const lastAct = s.last_activity ? new Date(Number(s.last_activity)).toISOString() : 'N/A';
    const ageMin = s.last_activity ? Math.round((now.getTime() - Number(s.last_activity)) / 60000) : 'N/A';
    console.log(`  user: ${s.user_id}, lastActivity: ${lastAct} (${ageMin} min ago), expires: ${s.expire}`);
  }

  // 2. Let's show what users logged in in last 30 days (for "this month" comparison)
  const recentUsers = await pool.query(
    `SELECT id, username, name, role, last_login_at 
     FROM users 
     WHERE last_login_at >= $1 
     ORDER BY last_login_at DESC`,
    [thirtyDaysAgo]
  );
  console.log("\n=== USERS WITH last_login_at >= 30 days ago ===");
  console.log("Count:", recentUsers.rows.length);
  recentUsers.rows.forEach(u => {
    console.log(`  ${u.name} (${u.role}, ${u.username}) - last login: ${u.last_login_at}`);
  });

  // 3. Total users for context
  const totalUsers = await pool.query(`SELECT COUNT(*) as cnt FROM users`);
  console.log("\nTotal users in DB:", totalUsers.rows[0].cnt);

  // 4. Check all users table to see who is actually active
  const allUsers = await pool.query(
    `SELECT name, role, username, is_active, last_login_at FROM users ORDER BY last_login_at DESC NULLS LAST LIMIT 20`
  );
  console.log("\n=== ALL USERS (top 20 by last_login_at) ===");
  allUsers.rows.forEach(u => {
    console.log(`  ${u.name} (${u.role}) active=${u.is_active} lastLogin=${u.last_login_at || 'never'}`);
  });

  await pool.end();
}

main().catch(e => { console.error(e.message); pool.end(); });
