const { Pool } = require('pg');
const fs = require('fs');
const p = new Pool({ host: '34.46.225.176', port: 5432, database: 'click_analytics', user: 'postgres', password: 'Sheldon@01' });

async function main() {
  // Run remaining 0009 migrations
  const files = [
    'migrations/0009_learner_profiles_diagnostics.sql',
    'migrations/0009_performance_indexes.sql',
  ];
  for (const f of files) {
    const sql = fs.readFileSync(f, 'utf8');
    await p.query(sql);
    console.log(`Applied: ${f}`);
  }
  
  // Verify learner_profiles exists
  const { rows } = await p.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='learnhub' AND table_name IN ('learner_profiles','diagnostic_results') ORDER BY table_name`);
  console.log('Tables verified:', rows.map(x => x.table_name).join(', '));
  
  await p.end();
}
main().catch(e => { console.error(e.message); process.exit(1); });
