const { Pool } = require('pg');
const p = new Pool({ host: '34.46.225.176', port: 5432, database: 'click_analytics', user: 'postgres', password: 'Sheldon@01' });

async function main() {
  // Get all badge rules with assessment_pass type 
  const rules = await p.query("SELECT br.badge_id, b.title as badge_title, br.rule_type, br.rule_params FROM learnhub.cms_badge_rules br JOIN learnhub.cms_badges b ON b.badge_id = br.badge_id WHERE b.status='published'");
  
  // Get all passed assessments per user
  const passed = await p.query("SELECT DISTINCT aa.user_id, u.name, aa.assessment_id FROM learnhub.assessment_attempts aa JOIN learnhub.users u ON u.id = aa.user_id WHERE aa.passed = true");
  
  // Get all completed units per user
  const units = await p.query("SELECT up.user_id, u.name, up.unit_id FROM learnhub.cms_unit_progress up JOIN learnhub.users u ON u.id = up.user_id WHERE up.status='completed'");
  
  // Build lookup maps
  const userPassedAssessments = {};
  passed.rows.forEach(r => {
    if (!userPassedAssessments[r.user_id]) userPassedAssessments[r.user_id] = { name: r.name, assessments: new Set() };
    userPassedAssessments[r.user_id].assessments.add(r.assessment_id);
  });
  
  const userCompletedUnits = {};
  units.rows.forEach(r => {
    if (!userCompletedUnits[r.user_id]) userCompletedUnits[r.user_id] = { name: r.name, units: new Set() };
    userCompletedUnits[r.user_id].units.add(r.unit_id);
  });
  
  // Group rules by badge
  const badgeRules = {};
  rules.rows.forEach(r => {
    if (!badgeRules[r.badge_id]) badgeRules[r.badge_id] = { title: r.badge_title, rules: [] };
    badgeRules[r.badge_id].rules.push({ ruleType: r.rule_type, ruleParams: r.rule_params });
  });
  
  // Get all active users
  const allUsers = await p.query("SELECT id, name, role FROM learnhub.users WHERE role = 'learner' OR role IS NULL");
  
  // Get existing issued badges
  const existingIssued = await p.query("SELECT user_id, badge_id FROM learnhub.issued_badges");
  const issuedSet = new Set(existingIssued.rows.map(r => r.user_id + ':' + r.badge_id));
  
  console.log("=== BADGE ELIGIBILITY ANALYSIS ===\n");
  
  // For each badge, check which users qualify
  for (const [badgeId, badge] of Object.entries(badgeRules)) {
    const eligible = [];
    const alreadyEarned = [];
    const missing = [];
    
    for (const user of allUsers.rows) {
      const already = issuedSet.has(user.id + ':' + badgeId);
      let allPassed = true;
      const missingRules = [];
      
      for (const rule of badge.rules) {
        let passed = false;
        if (rule.ruleType === 'assessment_pass') {
          passed = userPassedAssessments[user.id]?.assessments.has(rule.ruleParams.assessmentId) || false;
        } else if (rule.ruleType === 'unit_complete') {
          passed = userCompletedUnits[user.id]?.units.has(rule.ruleParams.unitId) || false;
        } else if (rule.ruleType === 'path_complete') {
          passed = false; // no completed paths
        }
        if (!passed) {
          allPassed = false;
          missingRules.push(rule.ruleType + ':' + JSON.stringify(rule.ruleParams));
        }
      }
      
      if (already) {
        alreadyEarned.push(user.name);
      } else if (allPassed) {
        eligible.push(user.name);
      }
    }
    
    if (eligible.length > 0 || alreadyEarned.length > 0) {
      console.log("Badge: " + badge.title);
      console.log("  Rules: " + badge.rules.map(r => r.ruleType).join(' + '));
      if (alreadyEarned.length > 0) console.log("  Already earned: " + alreadyEarned.join(', '));
      if (eligible.length > 0) console.log("  ** ELIGIBLE BUT NOT AWARDED: " + eligible.join(', ') + " **");
      console.log("");
    }
  }
  
  await p.end();
}
main().catch(e => { console.error(e.message); process.exit(1); });
