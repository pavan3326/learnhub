const { Client } = require('pg');
const c = new Client({ host:'34.46.225.176', port:5432, database:'click_analytics', user:'postgres', password:'Sheldon@01' });

c.connect().then(async () => {
  // Find ALL needs_review attempts that scored >= pass threshold but are marked passed=false
  const r = await c.query(`
    SELECT 
      u.name as learner_name,
      ca.title as assessment_title,
      ca.pass_score_percent,
      aa.attempt_id,
      aa.attempt_number,
      aa.percent_score,
      aa.passed,
      aa.status
    FROM learnhub.assessment_attempts aa
    JOIN learnhub.users u ON u.id = aa.user_id
    JOIN learnhub.cms_assessments ca ON ca.assessment_id = aa.assessment_id
    WHERE aa.status = 'needs_review'
      AND aa.passed = false
      AND aa.percent_score >= COALESCE(ca.pass_score_percent, 0)
    ORDER BY u.name, ca.title
  `);

  console.log('=== NEEDS_REVIEW attempts that should be PASSED ===');
  console.log('Found:', r.rows.length);
  r.rows.forEach(row => {
    console.log(`  ${row.learner_name} | ${row.assessment_title} | score: ${row.percent_score}% (threshold: ${row.pass_score_percent}%) | attempt ${row.attempt_number} | id: ${row.attempt_id}`);
  });

  if (r.rows.length > 0) {
    // Fix them all
    const ids = r.rows.map(row => row.attempt_id);
    const fix = await c.query(
      `UPDATE learnhub.assessment_attempts SET passed = true WHERE attempt_id = ANY($1) RETURNING attempt_id, percent_score, passed`,
      [ids]
    );
    console.log('\nFixed', fix.rowCount, 'attempts');
    fix.rows.forEach(row => console.log('  ', row.attempt_id, '- score:', row.percent_score + '%, passed:', row.passed));
  }

  await c.end();
}).catch(e => { console.error(e.message); process.exit(1); });
