const { Client } = require('pg');
const c = new Client({ host:'34.46.225.176', port:5432, database:'click_analytics', user:'postgres', password:'Sheldon@01' });

c.connect().then(async () => {
  // Get Sonal's attempts on the failed assessment
  const r = await c.query(`
    SELECT aa.attempt_id, aa.attempt_number, aa.status, aa.percent_score, aa.passed, aa.submitted_at
    FROM learnhub.assessment_attempts aa
    JOIN learnhub.users u ON u.id = aa.user_id
    JOIN learnhub.cms_assessments ca ON ca.assessment_id = aa.assessment_id
    WHERE u.username = 'sonal.mishra'
      AND ca.title LIKE '%WealthForce%Overview%'
    ORDER BY aa.attempt_number
  `);
  console.log('=== Sonal Mishra - WealthForce Overview Assessment Attempts ===');
  r.rows.forEach(a => {
    console.log(`  Attempt ${a.attempt_number} | ${a.status} | score: ${a.percent_score}% | passed: ${a.passed} | submitted: ${a.submitted_at} | id: ${a.attempt_id}`);
  });
  await c.end();
}).catch(e => { console.error(e.message); process.exit(1); });
