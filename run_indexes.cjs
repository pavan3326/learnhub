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
    // Set search_path on this single connection
    await client.query('SET search_path TO learnhub, public');
    console.log('search_path set to learnhub, public');

    // Read the migration file
    const sql = fs.readFileSync('migrations/0009_performance_indexes.sql', 'utf8');
    
    // Extract CREATE INDEX statements
    const statements = sql
      .split(';')
      .map(s => s.replace(/--[^\n]*/g, '').trim()) // strip inline comments
      .filter(s => s.toUpperCase().startsWith('CREATE'));

    console.log(`Found ${statements.length} CREATE INDEX statements\n`);

    let created = 0;
    let skipped = 0;

    for (const stmt of statements) {
      try {
        await client.query(stmt);
        const match = stmt.match(/idx_\w+/i);
        console.log('OK:', match ? match[0] : stmt.substring(0, 60));
        created++;
      } catch (e) {
        if (e.message.includes('does not exist')) {
          const match = stmt.match(/ON\s+(\w+)/i);
          console.log('SKIP (table missing):', match ? match[1] : 'unknown');
          skipped++;
        } else {
          console.error('ERR:', e.message);
        }
      }
    }

    console.log(`\nDone: ${created} created, ${skipped} skipped`);
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(e => { console.error(e); process.exit(1); });
