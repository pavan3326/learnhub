const { Pool } = require('pg');
const fs = require('fs');

const pool = new Pool({
  host: '34.46.225.176',
  port: 5432,
  database: 'click_analytics',
  user: 'postgres',
  password: 'Sheldon@01',
});

async function run() {
  const client = await pool.connect();
  try {
    const sql = fs.readFileSync('./migrations/0013_platform_settings.sql', 'utf8');
    await client.query(sql);
    console.log('Migration 0013 applied successfully');
    
    const { rows } = await client.query('SELECT * FROM learnhub.platform_settings ORDER BY key');
    console.table(rows);
  } catch (err) {
    console.error('Migration failed:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
}
run();
