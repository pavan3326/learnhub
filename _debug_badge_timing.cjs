const { Pool } = require('pg');
const p = new Pool({ host: '34.46.225.176', port: 5432, database: 'click_analytics', user: 'postgres', password: 'Sheldon@01' });

async function main() {
  // 1) When were badges created?
  const badgeCreated = await p.query("SELECT title, status, created_at FROM learnhub.cms_badges ORDER BY created_at LIMIT 5");
  console.log("=== EARLIEST BADGES CREATED ===");
  badgeCreated.rows.forEach(r => console.log(r.created_at + " | " + r.status + " | " + r.title));

  const badgeLast = await p.query("SELECT title, status, created_at FROM learnhub.cms_badges ORDER BY created_at DESC LIMIT 5");
  console.log("\n=== LATEST BADGES CREATED ===");
  badgeLast.rows.forEach(r => console.log(r.created_at + " | " + r.status + " | " + r.title));

  // 2) When did learners first complete units?
  const unitFirst = await p.query("SELECT u.name, MIN(up.completed_at) as first_completed FROM learnhub.cms_unit_progress up JOIN learnhub.users u ON u.id = up.user_id WHERE up.status='completed' GROUP BY u.name ORDER BY first_completed");
  console.log("\n=== FIRST UNIT COMPLETION PER LEARNER ===");
  unitFirst.rows.forEach(r => console.log(r.first_completed + " | " + r.name));

  // 3) When did learners pass assessments?
  const asmtFirst = await p.query("SELECT u.name, MIN(aa.submitted_at) as first_pass FROM learnhub.assessment_attempts aa JOIN learnhub.users u ON u.id = aa.user_id WHERE aa.passed = true GROUP BY u.name ORDER BY first_pass");
  console.log("\n=== FIRST ASSESSMENT PASS PER LEARNER ===");
  asmtFirst.rows.forEach(r => console.log(r.first_pass + " | " + r.name));

  // 4) When were Manish's 3 backfilled badges originally issued?
  const manishBadges = await p.query("SELECT ib.issued_at, ib.trigger_type, b.title FROM learnhub.issued_badges ib JOIN learnhub.cms_badges b ON b.badge_id = ib.badge_id JOIN learnhub.users u ON u.id = ib.user_id WHERE u.name LIKE '%Manish%' ORDER BY ib.issued_at");
  console.log("\n=== MANISH'S BADGES ===");
  manishBadges.rows.forEach(r => console.log(r.issued_at + " | " + r.trigger_type + " | " + r.title));

  // 5) Check a specific badge rule: e.g. "Operational Entity Management Competency"
  // Sonal should have got this in real-time. Let's check what Sonal completed and when
  const sonalUnits = await p.query("SELECT up.unit_id, up.status, up.completed_at, lu.title FROM learnhub.cms_unit_progress up JOIN learnhub.users u ON u.id = up.user_id LEFT JOIN learnhub.cms_learning_units lu ON lu.unit_id = up.unit_id WHERE u.name LIKE '%Sonal%' AND up.status = 'completed' ORDER BY up.completed_at");
  console.log("\n=== SONAL'S COMPLETED UNITS ===");
  sonalUnits.rows.forEach(r => console.log(r.completed_at + " | " + r.unit_id + " | " + r.title));

  const sonalAssessments = await p.query("SELECT aa.assessment_id, aa.passed, aa.submitted_at, a.title FROM learnhub.assessment_attempts aa JOIN learnhub.users u ON u.id = aa.user_id LEFT JOIN learnhub.cms_assessments a ON a.assessment_id = aa.assessment_id WHERE u.name LIKE '%Sonal%' AND aa.passed = true ORDER BY aa.submitted_at");
  console.log("\n=== SONAL'S PASSED ASSESSMENTS ===");
  sonalAssessments.rows.forEach(r => console.log(r.submitted_at + " | " + r.assessment_id + " | " + r.title));

  // 6) Check the badge that Sonal should have earned: "Operational Entity Management Competency"
  const oem = await p.query("SELECT br.rule_type, br.rule_params FROM learnhub.cms_badge_rules br JOIN learnhub.cms_badges b ON b.badge_id = br.badge_id WHERE b.title = 'Operational Entity Management Competency'");
  console.log("\n=== 'Operational Entity Management' RULES ===");
  oem.rows.forEach(r => console.log(r.rule_type + ": " + JSON.stringify(r.rule_params)));

  await p.end();
}
main().catch(e => { console.error(e.message); process.exit(1); });
