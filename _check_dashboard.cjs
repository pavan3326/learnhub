const pg = require('pg');
const c = new pg.Client({
  host: '34.46.225.176',
  database: 'click_analytics',
  user: 'postgres',
  password: 'Sheldon@01'
});

c.connect().then(async () => {
  // Find all unit-related and module-related tables
  const schemas = await c.query(`
    SELECT table_schema, table_name 
    FROM information_schema.tables 
    WHERE table_name LIKE '%unit%' OR table_name LIKE '%module%'
    ORDER BY 1,2
  `);
  console.log('=== Unit & Module tables ===');
  console.table(schemas.rows);

  // Check cms_module_units structure
  const cols = await c.query(`
    SELECT column_name, data_type
    FROM information_schema.columns
    WHERE table_schema = 'learnhub' AND table_name = 'cms_module_units'
    ORDER BY ordinal_position
  `);
  console.log('\n=== cms_module_units columns ===');
  console.table(cols.rows);

  // Count units per product through module joins
  const r2 = await c.query(`
    SELECT e.user_id, u.name, p.title as product, e.status, e.progress,
      (SELECT COUNT(DISTINCT mu.unit_id)
       FROM learnhub.cms_product_modules pm
       JOIN learnhub.cms_module_units mu ON pm.module_id = mu.module_id
       WHERE pm.product_id = e.product_id) as total_units,
      (SELECT COUNT(DISTINCT up2.unit_id)
       FROM learnhub.cms_unit_progress up2
       JOIN learnhub.cms_module_units mu2 ON up2.unit_id = mu2.unit_id
       JOIN learnhub.cms_product_modules pm2 ON mu2.module_id = pm2.module_id
       WHERE pm2.product_id = e.product_id AND up2.user_id = e.user_id AND up2.status = 'completed') as completed_units
    FROM learnhub.cms_product_enrollments e
    JOIN learnhub.users u ON e.user_id = u.id
    JOIN learnhub.cms_products p ON e.product_id = p.product_id
    ORDER BY e.progress DESC
  `);
  console.log('\n=== Enrollment progress detail ===');
  console.table(r2.rows.map(r => ({
    user: r.name,
    product: r.product?.substring(0, 30),
    status: r.status,
    stored_pct: r.progress + '%',
    total_units: r.total_units,
    completed: r.completed_units,
    actual_pct: r.total_units > 0 ? Math.round(r.completed_units / r.total_units * 100) + '%' : '0%'
  })));

  // Assessment scores
  const r3 = await c.query(`
    SELECT status, COUNT(*) as cnt, ROUND(AVG(percent_score)) as avg_score
    FROM learnhub.assessment_attempts
    WHERE percent_score IS NOT NULL
    GROUP BY status
  `);
  console.log('\n=== Assessment scores by status ===');
  console.table(r3.rows);

  // Active sessions
  const r4 = await c.query(`
    SELECT COUNT(DISTINCT (sess->>'userId')) as active_users,
      COUNT(*) as total_sessions
    FROM learnhub.session
    WHERE expire > NOW()
  `);
  console.log('\n=== Active sessions ===');
  console.table(r4.rows);

  await c.end();
}).catch(e => { console.error(e); process.exit(1); });
