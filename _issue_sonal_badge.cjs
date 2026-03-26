const { Client } = require('pg');
const c = new Client({ host:'34.46.225.176', port:5432, database:'click_analytics', user:'postgres', password:'Sheldon@01' });

c.connect().then(async () => {
  const sonalId = '101ebfd9-afc1-480a-83a7-619819c9afa7';

  // Get the badge details
  const badge = await c.query(`
    SELECT badge_id, title FROM learnhub.cms_badges 
    WHERE title = 'Wealth Management & Platform Alignment' AND status = 'published'
  `);
  
  if (badge.rows.length === 0) {
    console.log('Badge not found!');
    await c.end();
    return;
  }

  const badgeId = badge.rows[0].badge_id;
  console.log('Issuing badge:', badge.rows[0].title, '(', badgeId, ')');

  // Check not already issued
  const existing = await c.query(
    'SELECT 1 FROM learnhub.issued_badges WHERE user_id=$1 AND badge_id=$2',
    [sonalId, badgeId]
  );
  if (existing.rows.length > 0) {
    console.log('Already issued!');
    await c.end();
    return;
  }

  // Issue the badge
  const r = await c.query(`
    INSERT INTO learnhub.issued_badges (user_id, badge_id, issued_at, earned_from, trigger_type)
    VALUES ($1, $2, NOW(), 'system', 'assessment_pass')
    RETURNING issued_badge_id, issued_at
  `, [sonalId, badgeId]);

  console.log('Badge issued!', r.rows[0]);

  // Verify total badges for Sonal
  const total = await c.query(
    'SELECT COUNT(*) as count FROM learnhub.issued_badges WHERE user_id=$1',
    [sonalId]
  );
  console.log('Sonal now has', total.rows[0].count, 'total badges');

  await c.end();
}).catch(e => { console.error(e.message); process.exit(1); });
