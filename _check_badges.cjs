const { Pool } = require('pg');
const p = new Pool({ host: '34.46.225.176', port: 5432, database: 'click_analytics', user: 'postgres', password: 'Sheldon@01' });

async function main() {
  // 1) Count total badges
  const badges = await p.query("SELECT badge_id, title, status, tier, category FROM learnhub.cms_badges ORDER BY status, title");
  console.log("=== ALL BADGES (" + badges.rows.length + ") ===");
  badges.rows.forEach(b => console.log(b.status + " | " + b.tier + " | " + b.category + " | " + b.title));

  // 2) Badge rules
  const rules = await p.query("SELECT br.badge_id, b.title as badge_title, br.rule_type, br.rule_params FROM learnhub.cms_badge_rules br JOIN learnhub.cms_badges b ON b.badge_id = br.badge_id ORDER BY b.title");
  console.log("\n=== BADGE RULES (" + rules.rows.length + ") ===");
  rules.rows.forEach(r => console.log(r.badge_title + " => " + r.rule_type + ": " + JSON.stringify(r.rule_params)));

  // 3) Issued badges per user
  const issued = await p.query("SELECT ib.user_id, u.name, ib.badge_id, b.title as badge_title, ib.trigger_type, ib.issued_at FROM learnhub.issued_badges ib JOIN learnhub.users u ON u.id = ib.user_id JOIN learnhub.cms_badges b ON b.badge_id = ib.badge_id ORDER BY u.name, ib.issued_at");
  console.log("\n=== ISSUED BADGES (" + issued.rows.length + ") ===");
  issued.rows.forEach(r => console.log(r.name + " | " + r.badge_title + " | trigger=" + r.trigger_type + " | " + r.issued_at));

  // 4) Count by user
  const perUser = await p.query("SELECT u.name, count(*) as badge_count FROM learnhub.issued_badges ib JOIN learnhub.users u ON u.id = ib.user_id GROUP BY u.name ORDER BY badge_count DESC");
  console.log("\n=== BADGES PER USER ===");
  perUser.rows.forEach(r => console.log(r.name + ": " + r.badge_count));

  // 5) Total active learners with any progress
  const learners = await p.query("SELECT count(DISTINCT user_id) as cnt FROM learnhub.cms_unit_progress WHERE status='completed'");
  console.log("\n=== LEARNERS WITH COMPLETED UNITS: " + learners.rows[0].cnt + " ===");

  // 6) Learners with completed paths
  const pathComplete = await p.query("SELECT u.name, pp.path_id, lp.title as path_title, pp.status FROM learnhub.cms_path_progress pp JOIN learnhub.users u ON u.id = pp.user_id LEFT JOIN learnhub.cms_learning_paths lp ON lp.path_id = pp.path_id WHERE pp.status='completed' ORDER BY u.name");
  console.log("\n=== COMPLETED PATHS (" + pathComplete.rows.length + ") ===");
  pathComplete.rows.forEach(r => console.log(r.name + " | " + (r.path_title || r.path_id)));

  // 7) Learners with passed assessments
  const passedAssessments = await p.query("SELECT DISTINCT u.name, aa.assessment_id, a.title as assessment_title FROM learnhub.assessment_attempts aa JOIN learnhub.users u ON u.id = aa.user_id LEFT JOIN learnhub.cms_assessments a ON a.assessment_id = aa.assessment_id WHERE aa.passed = true ORDER BY u.name");
  console.log("\n=== PASSED ASSESSMENTS (" + passedAssessments.rows.length + ") ===");
  passedAssessments.rows.forEach(r => console.log(r.name + " | " + (r.assessment_title || r.assessment_id)));

  await p.end();
}
main().catch(e => { console.error(e.message); process.exit(1); });
