const { Client } = require('pg');
const c = new Client({ host:'34.46.225.176', port:5432, database:'click_analytics', user:'postgres', password:'Sheldon@01' });

c.connect().then(async () => {
  // Fix Sonal's attempt 3: 75% >= 70% threshold, should be passed = true
  const attemptId = 'c31ea26f-6f5b-4544-a53e-0f2ed933d232';
  
  const r = await c.query(
    `UPDATE learnhub.assessment_attempts 
     SET passed = true 
     WHERE attempt_id = $1 
     RETURNING attempt_id, attempt_number, status, percent_score, passed`,
    [attemptId]
  );
  
  console.log('=== Fixed Sonal attempt 3 ===');
  console.log(r.rows[0]);

  // Also fix attempt 1 which has needs_review status and 0% — check if it should also be needs_review
  // Attempt 1: needs_review, 0% — correct (not passed)
  // Attempt 2: submitted, 0% — correct (not passed) 
  // Attempt 3: needs_review, 75% — NOW fixed to passed=true

  // Now trigger badge check for Sonal on this assessment
  // First get Sonal's user_id and assessment_id
  const sonal = await c.query(
    `SELECT u.id as user_id, aa.assessment_id 
     FROM learnhub.assessment_attempts aa 
     JOIN learnhub.users u ON u.id = aa.user_id 
     WHERE aa.attempt_id = $1`,
    [attemptId]
  );
  console.log('Sonal userId:', sonal.rows[0]?.user_id);
  console.log('Assessment:', sonal.rows[0]?.assessment_id);

  // Verify the fix
  const verify = await c.query(
    `SELECT attempt_number, status, percent_score, passed 
     FROM learnhub.assessment_attempts 
     WHERE attempt_id = $1`,
    [attemptId]
  );
  console.log('\nVerification:', verify.rows[0]);

  await c.end();
}).catch(e => { console.error(e.message); process.exit(1); });
