const { Client } = require('pg');
(async () => {
  const c = new Client({ host: '34.46.225.176', port: 5432, user: 'postgres', password: 'Sheldon@01', database: 'click_analytics' });
  await c.connect();
  const s = 'learnhub';

  const { rows: units } = await c.query(`SELECT unit_id, title FROM ${s}.cms_learning_units`);
  const unitIds = units.map(u => u.unit_id);
  console.log(`Found ${units.length} units to delete:`);
  units.forEach(u => console.log(`  - ${u.title} (${u.unit_id})`));
  if (unitIds.length === 0) { console.log('Nothing to delete.'); await c.end(); return; }

  const idList = unitIds.map((_, i) => `$${i + 1}`).join(',');

  // Get linked assessment IDs
  const { rows: aLinks } = await c.query(`SELECT assessment_id FROM ${s}.cms_unit_assessments WHERE unit_id IN (${idList})`, unitIds);
  const assessmentIds = aLinks.map(a => a.assessment_id);

  // Get badge rules referencing these units/assessments
  const { rows: allRules } = await c.query(`SELECT id, badge_id, rule_params FROM ${s}.cms_badge_rules`);
  const ruleIdsToDelete = [];
  const badgeIdsToCheck = new Set();
  for (const rule of allRules) {
    const p = rule.rule_params;
    if (p && (unitIds.includes(p.unitId) || assessmentIds.includes(p.assessmentId))) {
      ruleIdsToDelete.push(rule.id);
      badgeIdsToCheck.add(rule.badge_id);
    }
  }

  // Get SCORM package/asset IDs from blocks
  const { rows: scormBlocks } = await c.query(`SELECT content_data FROM ${s}.cms_unit_blocks WHERE unit_id IN (${idList}) AND block_type = 'scorm'`, unitIds);
  const scormPkgIds = [], assetIds = new Set();
  for (const b of scormBlocks) {
    if (b.content_data?.scormPackageId) scormPkgIds.push(b.content_data.scormPackageId);
    if (b.content_data?.assetId) assetIds.add(b.content_data.assetId);
  }
  if (scormPkgIds.length > 0) {
    const spL = scormPkgIds.map((_, i) => `$${i + 1}`).join(',');
    const { rows: pkgs } = await c.query(`SELECT asset_id FROM ${s}.scorm_packages WHERE package_id IN (${spL})`, scormPkgIds);
    pkgs.forEach(p => { if (p.asset_id) assetIds.add(p.asset_id); });
  }

  console.log(`\nRelated: ${assessmentIds.length} assessments, ${ruleIdsToDelete.length} badge rules, ${badgeIdsToCheck.size} badges, ${scormPkgIds.length} SCORM pkgs, ${assetIds.size} assets`);
  console.log('\n=== DELETING ===');

  // Studio imports FIRST (references scorm_packages)
  let r0 = await c.query(`DELETE FROM ${s}.cms_studio_imports WHERE unit_id IN (${idList})`, unitIds);
  console.log(`  Studio imports: ${r0.rowCount}`);

  // SCORM runtime + packages
  if (scormPkgIds.length > 0) {
    const spL = scormPkgIds.map((_, i) => `$${i + 1}`).join(',');
    let r = await c.query(`DELETE FROM ${s}.scorm_runtime_data WHERE package_id IN (${spL})`, scormPkgIds);
    console.log(`  SCORM runtime: ${r.rowCount}`);
    r = await c.query(`DELETE FROM ${s}.scorm_packages WHERE package_id IN (${spL})`, scormPkgIds);
    console.log(`  SCORM packages: ${r.rowCount}`);
  }

  // Badge rules + orphaned badges
  if (ruleIdsToDelete.length > 0) {
    const rL = ruleIdsToDelete.map((_, i) => `$${i + 1}`).join(',');
    const r = await c.query(`DELETE FROM ${s}.cms_badge_rules WHERE id IN (${rL})`, ruleIdsToDelete);
    console.log(`  Badge rules: ${r.rowCount}`);
  }
  for (const bid of badgeIdsToCheck) {
    const { rows: [{ count }] } = await c.query(`SELECT count(*)::int as count FROM ${s}.cms_badge_rules WHERE badge_id = $1`, [bid]);
    if (parseInt(count) === 0) {
      await c.query(`DELETE FROM ${s}.issued_badges WHERE badge_id = $1`, [bid]);
      await c.query(`DELETE FROM ${s}.cms_badges WHERE badge_id = $1`, [bid]);
      console.log(`  Badge deleted: ${bid}`);
    }
  }

  // Assessment questions + options + attempts + assessments
  if (assessmentIds.length > 0) {
    const aL = assessmentIds.map((_, i) => `$${i + 1}`).join(',');
    const { rows: qRows } = await c.query(`SELECT question_id FROM ${s}.cms_assessment_questions WHERE assessment_id IN (${aL})`, assessmentIds);
    if (qRows.length > 0) {
      const qIds = qRows.map(q => q.question_id);
      const qL = qIds.map((_, i) => `$${i + 1}`).join(',');
      const r = await c.query(`DELETE FROM ${s}.cms_question_options WHERE question_id IN (${qL})`, qIds);
      console.log(`  Question options: ${r.rowCount}`);
    }
    try { await c.query(`DELETE FROM ${s}.assessment_attempts WHERE assessment_id IN (${aL})`, assessmentIds); } catch(e) {}
    let r = await c.query(`DELETE FROM ${s}.cms_assessment_questions WHERE assessment_id IN (${aL})`, assessmentIds);
    console.log(`  Assessment questions: ${r.rowCount}`);
    r = await c.query(`DELETE FROM ${s}.cms_unit_assessments WHERE unit_id IN (${idList})`, unitIds);
    console.log(`  Unit-assessment links: ${r.rowCount}`);
    try { await c.query(`DELETE FROM ${s}.cms_path_assessments WHERE assessment_id IN (${aL})`, assessmentIds); } catch(e) {}
    r = await c.query(`DELETE FROM ${s}.cms_assessments WHERE assessment_id IN (${aL})`, assessmentIds);
    console.log(`  Assessments: ${r.rowCount}`);
  }

  // Unit blocks, module links, skill/topic links
  let r;
  r = await c.query(`DELETE FROM ${s}.cms_unit_blocks WHERE unit_id IN (${idList})`, unitIds);
  console.log(`  Unit blocks: ${r.rowCount}`);
  r = await c.query(`DELETE FROM ${s}.cms_module_units WHERE unit_id IN (${idList})`, unitIds);
  console.log(`  Module-unit links: ${r.rowCount}`);
  r = await c.query(`DELETE FROM ${s}.cms_unit_skills WHERE unit_id IN (${idList})`, unitIds);
  console.log(`  Unit-skill links: ${r.rowCount}`);
  r = await c.query(`DELETE FROM ${s}.cms_unit_topics WHERE unit_id IN (${idList})`, unitIds);
  console.log(`  Unit-topic links: ${r.rowCount}`);

  // Progress, FAQs, prerequisites, path links
  try { r = await c.query(`DELETE FROM ${s}.cms_unit_progress WHERE unit_id IN (${idList})`, unitIds); console.log(`  Unit progress: ${r.rowCount}`); } catch(e) {}
  try { r = await c.query(`DELETE FROM ${s}.cms_unit_faqs WHERE unit_id IN (${idList})`, unitIds); console.log(`  Unit FAQs: ${r.rowCount}`); } catch(e) {}
  try {
    const dIds = [...unitIds, ...unitIds];
    const d1 = unitIds.map((_, i) => `$${i + 1}`).join(',');
    const d2 = unitIds.map((_, i) => `$${i + 1 + unitIds.length}`).join(',');
    r = await c.query(`DELETE FROM ${s}.cms_unit_prerequisites WHERE unit_id IN (${d1}) OR prerequisite_unit_id IN (${d2})`, dIds);
    console.log(`  Prerequisites: ${r.rowCount}`);
  } catch(e) {}
  try { r = await c.query(`DELETE FROM ${s}.cms_learning_path_units WHERE unit_id IN (${idList})`, unitIds); console.log(`  Path-unit links: ${r.rowCount}`); } catch(e) {}

  // (studio imports already deleted above)

  // Content/entity versions
  try { r = await c.query(`DELETE FROM ${s}.cms_content_versions WHERE entity_type='unit' AND entity_id IN (${idList})`, unitIds); console.log(`  Content versions: ${r.rowCount}`); } catch(e) {}
  try { r = await c.query(`DELETE FROM ${s}.cms_entity_versions WHERE entity_type='unit' AND entity_id IN (${idList})`, unitIds); console.log(`  Entity versions: ${r.rowCount}`); } catch(e) {}

  // Assets
  if (assetIds.size > 0) {
    const aIds = [...assetIds];
    const asL = aIds.map((_, i) => `$${i + 1}`).join(',');
    r = await c.query(`DELETE FROM ${s}.cms_assets WHERE asset_id IN (${asL})`, aIds);
    console.log(`  Assets: ${r.rowCount}`);
  }

  // Finally: learning units
  r = await c.query(`DELETE FROM ${s}.cms_learning_units WHERE unit_id IN (${idList})`, unitIds);
  console.log(`  Learning units: ${r.rowCount}`);

  console.log('\n=== COMPLETE ===');
  const { rows: [{ count: rem }] } = await c.query(`SELECT count(*)::int as count FROM ${s}.cms_learning_units`);
  console.log(`Remaining units: ${rem}`);
  await c.end();
})();
