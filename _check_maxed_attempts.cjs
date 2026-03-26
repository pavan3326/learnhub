const { Client } = require('pg');
const c = new Client({ host:'34.46.225.176', port:5432, database:'click_analytics', user:'postgres', password:'Sheldon@01' });

c.connect().then(async () => {
  // Find learners who've used all their allowed attempts
  const r = await c.query(`
    SELECT 
      u.id as user_id,
      u.name as learner_name,
      u.username,
      ca.assessment_id,
      ca.title as assessment_title,
      ca.max_attempts,
      COUNT(aa.attempt_id) FILTER (WHERE aa.status != 'in_progress') as completed_attempts,
      COUNT(aa.attempt_id) FILTER (WHERE aa.status = 'in_progress') as in_progress,
      BOOL_OR(aa.passed) as ever_passed,
      MAX(aa.percent_score) as best_score,
      STRING_AGG(DISTINCT aa.status, ', ') as statuses
    FROM learnhub.assessment_attempts aa
    JOIN learnhub.users u ON u.id = aa.user_id
    JOIN learnhub.cms_assessments ca ON ca.assessment_id = aa.assessment_id
    WHERE ca.max_attempts IS NOT NULL
    GROUP BY u.id, u.name, u.username, ca.assessment_id, ca.title, ca.max_attempts
    HAVING COUNT(aa.attempt_id) FILTER (WHERE aa.status != 'in_progress') >= ca.max_attempts
    ORDER BY u.name, ca.title
  `);

  console.log('=== LEARNERS WHO MAXED OUT ATTEMPTS ===');
  console.log('Found:', r.rows.length, 'cases\n');

  const needReset = [];
  r.rows.forEach(row => {
    const passed = row.ever_passed === true;
    console.log(`Learner: ${row.learner_name} (${row.username})`);
    console.log(`  Assessment: ${row.assessment_title}`);
    console.log(`  Attempts: ${row.completed_attempts}/${row.max_attempts} used | In Progress: ${row.in_progress}`);
    console.log(`  Passed: ${passed ? 'YES' : 'NO'} | Best Score: ${row.best_score}%`);
    console.log(`  Statuses: ${row.statuses}`);
    if (!passed) {
      needReset.push(row);
      console.log(`  >>> NEEDS RESET (never passed)`);
    }
    console.log();
  });

  // Also show all assessments with max_attempts for context
  const allAssess = await c.query(`
    SELECT ca.title, ca.max_attempts, ca.passing_score,
      COUNT(DISTINCT aa.user_id) as learners_attempted
    FROM learnhub.cms_assessments ca
    LEFT JOIN learnhub.assessment_attempts aa ON aa.assessment_id = ca.assessment_id
    WHERE ca.max_attempts IS NOT NULL
    GROUP BY ca.assessment_id, ca.title, ca.max_attempts, ca.passing_score
    ORDER BY ca.title
  `);

  console.log('=== ALL ASSESSMENTS WITH ATTEMPT LIMITS ===');
  allAssess.rows.forEach(a => {
    console.log(`  ${a.title} — max: ${a.max_attempts}, passing: ${a.passing_score}%, learners attempted: ${a.learners_attempted}`);
  });

  if (needReset.length > 0) {
    console.log('\n=== SUMMARY: NEED RESET (failed all attempts) ===');
    needReset.forEach(row => {
      console.log(`  ${row.learner_name} → ${row.assessment_title} (${row.completed_attempts}/${row.max_attempts}, best: ${row.best_score}%)`);
    });
  } else {
    console.log('\nNo learners need a reset — everyone who maxed out has passed at least once.');
  }

  await c.end();
}).catch(e => { console.error(e.message); process.exit(1); });
