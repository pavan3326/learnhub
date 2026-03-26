const { Client } = require('pg');
const c = new Client({ host:'34.46.225.176', port:5432, database:'click_analytics', user:'postgres', password:'Sheldon@01' });

c.connect().then(async () => {
  const sonalId = '101ebfd9-afc1-480a-83a7-619819c9afa7';
  const assessmentId = '381fdff1-5c32-46cd-97b1-b31769f498f4';

  // 1. Find badge rules that reference this assessment
  const rules = await c.query(`
    SELECT br.badge_id, br.rule_type, br.rule_params, cb.title as badge_title, cb.status
    FROM learnhub.cms_badge_rules br
    JOIN learnhub.cms_badges cb ON cb.badge_id = br.badge_id
    WHERE br.rule_type = 'assessment_pass'
      AND br.rule_params->>'assessmentId' = $1
  `, [assessmentId]);

  console.log('=== Badge rules linked to this assessment ===');
  rules.rows.forEach(r => console.log(`  Badge: "${r.badge_title}" (${r.status})`));

  // 2. Sonal's current badges
  const existing = await c.query(`
    SELECT cb.title FROM learnhub.issued_badges ib
    JOIN learnhub.cms_badges cb ON cb.badge_id = ib.badge_id
    WHERE ib.user_id = $1 ORDER BY ib.issued_at
  `, [sonalId]);
  console.log('\n=== Sonal\'s current badges (' + existing.rows.length + ') ===');
  existing.rows.forEach(b => console.log(`  - ${b.title}`));

  // 3. For each badge linked to this assessment, check if Sonal meets ALL rules
  for (const badge of rules.rows) {
    const allRules = await c.query(
      'SELECT id, rule_type, rule_params FROM learnhub.cms_badge_rules WHERE badge_id = $1',
      [badge.badge_id]
    );
    console.log(`\n=== Checking badge: "${badge.badge_title}" (${allRules.rows.length} rules) ===`);

    let allMet = true;
    for (const rule of allRules.rows) {
      const p = rule.rule_params;
      let met = false;
      if (rule.rule_type === 'assessment_pass') {
        const r = await c.query(
          'SELECT 1 FROM learnhub.assessment_attempts WHERE user_id=$1 AND assessment_id=$2 AND passed=true LIMIT 1',
          [sonalId, p.assessmentId]
        );
        met = r.rows.length > 0;
      } else if (rule.rule_type === 'unit_complete') {
        const r = await c.query(
          "SELECT 1 FROM learnhub.cms_unit_progress WHERE user_id=$1 AND unit_id=$2 AND status='completed' LIMIT 1",
          [sonalId, p.unitId]
        );
        met = r.rows.length > 0;
      } else if (rule.rule_type === 'path_complete') {
        const r = await c.query(
          'SELECT 1 FROM learnhub.cms_path_progress WHERE user_id=$1 AND path_id=$2 AND progress_percent >= 100 LIMIT 1',
          [sonalId, p.pathId]
        );
        met = r.rows.length > 0;
      }
      console.log(`  Rule: ${rule.rule_type} → ${met ? 'MET' : 'NOT MET'} (${JSON.stringify(p)})`);
      if (!met) allMet = false;
    }

    const alreadyHas = existing.rows.some(b => b.title === badge.badge_title);
    if (allMet && !alreadyHas) {
      console.log(`  >>> ELIGIBLE — Should issue this badge!`);
    } else if (allMet && alreadyHas) {
      console.log(`  Already has this badge.`);
    } else {
      console.log(`  Not all rules met yet.`);
    }
  }

  await c.end();
}).catch(e => { console.error(e.message); process.exit(1); });
