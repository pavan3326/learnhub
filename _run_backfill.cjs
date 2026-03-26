const { Pool } = require('pg');
const p = new Pool({ host: '34.46.225.176', port: 5432, database: 'click_analytics', user: 'postgres', password: 'Sheldon@01' });

async function main() {
  // Get an admin user id
  const admin = await p.query("SELECT id, name, role FROM learnhub.users WHERE role = 'admin' LIMIT 1");
  console.log('Admin:', JSON.stringify(admin.rows[0]));

  // Get all users with learning progress
  const activeUsers = await p.query("SELECT DISTINCT u.id, u.name FROM learnhub.users u WHERE EXISTS (SELECT 1 FROM learnhub.cms_unit_progress up WHERE up.user_id = u.id) OR EXISTS (SELECT 1 FROM learnhub.assessment_attempts aa WHERE aa.user_id = u.id)");

  // Pre-load completion data
  const unitProg = await p.query("SELECT user_id, unit_id, status FROM learnhub.cms_unit_progress");
  const completedUnits = new Set(unitProg.rows.filter(r => r.status === 'completed').map(r => r.user_id + ':' + r.unit_id));

  const attempts = await p.query("SELECT user_id, assessment_id, passed FROM learnhub.assessment_attempts");
  const passedAssessments = new Set(attempts.rows.filter(r => r.passed === true).map(r => r.user_id + ':' + r.assessment_id));

  const pathProg = await p.query("SELECT user_id, path_id, status FROM learnhub.cms_path_progress");
  const completedPaths = new Set(pathProg.rows.filter(r => r.status === 'completed').map(r => r.user_id + ':' + r.path_id));

  // Load badges + rules
  const badges = await p.query("SELECT * FROM learnhub.cms_badges WHERE status = 'published'");
  const badgeRules = await p.query("SELECT * FROM learnhub.cms_badge_rules");
  const badgeRulesMap = {};
  badgeRules.rows.forEach(r => { (badgeRulesMap[r.badge_id] = badgeRulesMap[r.badge_id] || []).push(r); });

  // Load certs + rules
  const certs = await p.query("SELECT * FROM learnhub.cms_certifications WHERE status = 'published'");
  const certRules = await p.query("SELECT * FROM learnhub.cms_certification_rules");
  const certRulesMap = {};
  certRules.rows.forEach(r => { (certRulesMap[r.cert_id] = certRulesMap[r.cert_id] || []).push(r); });

  // Load existing issued
  const existingBadges = await p.query("SELECT user_id, badge_id FROM learnhub.issued_badges");
  const existingBadgeSet = new Set(existingBadges.rows.map(r => r.user_id + ':' + r.badge_id));
  const existingCerts = await p.query("SELECT user_id, cert_id FROM learnhub.issued_certifications");
  const existingCertSet = new Set(existingCerts.rows.map(r => r.user_id + ':' + r.cert_id));

  function evaluateRule(userId, ruleType, ruleParams) {
    switch (ruleType) {
      case 'assessment_pass': return passedAssessments.has(userId + ':' + (ruleParams && ruleParams.assessmentId));
      case 'unit_complete': return completedUnits.has(userId + ':' + (ruleParams && ruleParams.unitId));
      case 'path_complete': return completedPaths.has(userId + ':' + (ruleParams && ruleParams.pathId));
      default: return false;
    }
  }

  const results = [];

  for (const user of activeUsers.rows) {
    // Check badges
    for (const badge of badges.rows) {
      if (existingBadgeSet.has(user.id + ':' + badge.badge_id)) continue;
      const rules = badgeRulesMap[badge.badge_id] || [];
      if (rules.length === 0) continue;
      const allPass = rules.every(r => evaluateRule(user.id, r.rule_type, r.rule_params));
      if (allPass) {
        // Issue badge
        await p.query("INSERT INTO learnhub.issued_badges (user_id, badge_id, trigger_type) VALUES ($1, $2, $3)", [user.id, badge.badge_id, 'backfill']);
        existingBadgeSet.add(user.id + ':' + badge.badge_id);
        results.push({ type: 'badge', user: user.name, credential: badge.title });
      }
    }

    // Check certifications
    for (const cert of certs.rows) {
      if (existingCertSet.has(user.id + ':' + cert.cert_id)) continue;
      const rules = certRulesMap[cert.cert_id] || [];
      if (rules.length === 0) continue;
      const allPass = rules.every(r => evaluateRule(user.id, r.rule_type, r.rule_params));
      if (allPass) {
        await p.query("INSERT INTO learnhub.issued_certifications (user_id, cert_id, trigger_type) VALUES ($1, $2, $3)", [user.id, cert.cert_id, 'backfill']);
        existingCertSet.add(user.id + ':' + cert.cert_id);
        results.push({ type: 'cert', user: user.name, credential: cert.title });
      }
    }
  }

  console.log("\n=== BACKFILL RESULTS (" + results.length + " issued) ===");
  results.forEach(r => console.log(r.type.toUpperCase() + " | " + r.user + " | " + r.credential));

  if (results.length === 0) {
    console.log("No new credentials to issue.");
  }

  // Final count
  const finalBadges = await p.query("SELECT u.name, count(*) as cnt FROM learnhub.issued_badges ib JOIN learnhub.users u ON u.id = ib.user_id GROUP BY u.name ORDER BY cnt DESC");
  console.log("\n=== BADGES PER USER (after backfill) ===");
  finalBadges.rows.forEach(r => console.log(r.name + ": " + r.cnt));

  await p.end();
}
main().catch(e => { console.error(e.message); process.exit(1); });
