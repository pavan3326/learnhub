const { Pool } = require('pg');
const pool = new Pool({
  host: '34.46.225.176', port: 5432,
  database: 'click_analytics', user: 'postgres', password: 'Sheldon@01'
});

async function main() {
  // Steps have ON DELETE CASCADE from simulationId, so just delete simulations
  const r = await pool.query(
    "DELETE FROM learnhub.simulations WHERE title = 'Operations Portal Access Simulation'"
  );
  console.log('Deleted:', r.rowCount, 'orphaned simulations');
  await pool.end();
}

main().catch(e => { console.error(e); process.exit(1); });
