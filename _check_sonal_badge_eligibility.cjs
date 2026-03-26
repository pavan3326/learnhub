const { Client } = require('pg');
const c = new Client({ host:'34.46.225.176', port:5432, database:'click_analytics', user:'postgres', password:'Sheldon@01' });

c.connect().then(async () => {
  const sonalId = '101ebfd9-afc1-480a-83a7-619819c9afa7';
  const assessmentId = '381fdff1-5c32-46cd-97b1-b31769f498f4';

  // 0. Get badge_rules columns
  const cols = await c.query(`SELECT column_name FROM information_schema.columns WHERE table_schema='learnhub' AND table_name='cms_badge_rules' ORDER BY ordinal_position`);
  console.log('badge_rules columns:', cols.rows.map(r => r.column_name).join(', '));

  // 1. Find badge rules that reference this assessment
  const rules = await c.query(`
    SELECT br.badge_id, br.rule_type, br.entity_id, cb.title as badge_title, cb.status as badge_status
    FROM learnhub.cms_badge_rules br
    JOIN learnhub.cms_badges cb ON cb.badge_id = br.badge_id
    WHERE br.entity_id = $1
      AND br.rule_type = 'assessment_pass'
  `, [assessmentId]);

  console.log('=== Badge rules linked to this assessment ===');
  if (rules.rows.length === 0) {
    console.log('No direct badge rules for this assessment.');
  } else {
    rules.rows.forEach(r => console.log(`  Badge: ${r.badge_title} (${r.badge_status}) | rule: ${r.rule_type} | entity: ${r.entity_id}`));
  }

  // 2. Check what badges Sonal already has
  const existing = await c.query(`
    SELECT ib.badge_id, cb.title as badge_title, ib.issued_at
    FROM learnhub.issued_badges ib
    JOIN learnhub.cms_badges cb ON cb.badge_id = ib.badge_id
    WHERE ib.user_id = $1
    ORDER BY ib.issued_at
  `, [sonalId]);

  console.log('\n=== Sonal\'s current badges ===');
  existing.rows.forEach(b => console.log(`  ${b.badge_title} (issued: ${new Date(b.issued_at).toLocaleDateString()})`));

  // 3. Find ALL badges where Sonal meets ALL rules but doesn't have the badge yet
  const eligible = await c.query(`
    WITH badge_rule_counts AS (
      SELECT badge_id, COUNT(*) as total_rules
      FROM learnhub.cms_badge_rules
      GROUP BY badge_id
    ),
    sonal_passed_assessments AS (
      SELECT DISTINCT assessment_id FROM learnhub.assessment_attempts
      WHERE user_id = $1 AND passed = true
    ),
    sonal_completed_units AS (
      SELECT DISTINCT unit_id FROM learnhub.cms_unit_progress
      WHERE user_id = $1 AND status = 'completed'
    ),
    sonal_completed_paths AS (
      SELECT DISTINCT path_id FROM learnhub.cms_path_progress
      WHERE user_id = $1 AND progress_percent >= 100
    ),
    rules_met AS (
      SELECT br.badge_id, br.entity_id as rule_entity
      FROM learnhub.cms_badge_rules br
      WHERE 
        (br.rule_type = 'assessment_pass' AND br.entity_id IN (SELECT assessment_id FROM sonal_passed_assessments))
        OR (br.rule_type = 'unit_complete' AND br.entity_id IN (SELECT unit_id FROM sonal_completed_units))
        OR (br.rule_type = 'path_complete' AND br.entity_id IN (SELECT path_id FROM sonal_completed_paths))
    ),
    met_counts AS (
      SELECT badge_id, COUNT(*) as met_rules
      FROM rules_met
      GROUP BY badge_id
    )
    SELECT cb.badge_id, cb.title, brc.total_rules, mc.met_rules
    FROM badge_rule_counts brc
    JOIN met_counts mc ON mc.badge_id = brc.badge_id AND mc.met_rules >= brc.total_rules
    JOIN learnhub.cms_badges cb ON cb.badge_id = brc.badge_id
    WHERE cb.status = 'published'
      AND cb.badge_id NOT IN (SELECT badge_id FROM learnhub.issued_badges WHERE user_id = $1)
    ORDER BY cb.title
  `, [sonalId]);

  console.log('\n=== Badges Sonal is NOW eligible for but doesn\'t have ===');
  if (eligible.rows.length === 0) {
    console.log('None — she already has all badges she qualifies for.');
  } else {
    eligible.rows.forEach(b => console.log(`  >>> ${b.title} (${b.met_rules}/${b.total_rules} rules met)`));
  }

  await c.end();
}).catch(e => { console.error(e.message); process.exit(1); });
