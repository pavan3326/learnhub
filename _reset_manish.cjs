const pg = require('pg');
const c = new pg.Client({
  host: '34.46.225.176',
  user: 'postgres',
  password: 'Sheldon@01',
  database: 'click_analytics',
});

async function run() {
  await c.connect();
  
  // First check what tables exist
  const tables = await c.query(`
    SELECT table_schema, table_name 
    FROM information_schema.tables 
    WHERE table_name IN ('assessment_attempts', 'assessments', 'users')
    ORDER BY table_schema, table_name
  `);
  console.log('Tables found:');
  console.table(tables.rows);
  
  const schema = tables.rows[0]?.table_schema || 'public';
  console.log('Using schema:', schema);
  
  // Check users table columns
  const cols = await c.query(`
    SELECT column_name FROM information_schema.columns 
    WHERE table_schema = 'learnhub' AND table_name = 'users'
    ORDER BY ordinal_position
  `);
  console.log('Users columns:', cols.rows.map(r => r.column_name));
  
  const aaCols = await c.query(`
    SELECT column_name FROM information_schema.columns 
    WHERE table_schema = 'learnhub' AND table_name = 'assessment_attempts'
    ORDER BY ordinal_position
  `);
  console.log('Attempt columns:', aaCols.rows.map(r => r.column_name));

  // List Manish's attempts - assessment_attempts in learnhub, assessments in lms_studio
  const res = await c.query(`
    SELECT aa.attempt_id, aa.user_id, aa.assessment_id, 
           aa.status, aa.passed, aa.score, aa.started_at, aa.submitted_at
    FROM learnhub.assessment_attempts aa
    JOIN learnhub.users u ON u.id = aa.user_id
    WHERE u.name ILIKE '%manish%'
    ORDER BY aa.started_at DESC
  `);
  
  console.log(`\nFound ${res.rows.length} attempts for Manish:\n`);
  console.table(res.rows.map(r => ({
    attempt_id: r.attempt_id,
    assessment_id: r.assessment_id,
    status: r.status,
    passed: r.passed,
    score: r.score,
    started: r.started_at,
    submitted: r.submitted_at
  })));

  if (process.argv[2] === '--reset') {
    // Delete ALL Manish's attempts
    const userId = res.rows[0]?.user_id;
    if (userId) {
      const del = await c.query(
        'DELETE FROM learnhub.assessment_attempts WHERE user_id = $1',
        [userId]
      );
      console.log(`\nDeleted ${del.rowCount} attempts for user ${userId}`);
    }
  } else {
    console.log('\nRun with --reset to delete all attempts');
  }

  await c.end();
}

run().catch(e => { console.error(e); c.end(); });
