const { Client } = require('pg');

async function run() {
  const c = new Client({
    host: '34.46.225.176',
    port: 5432,
    user: 'postgres',
    password: 'Sheldon@01',
    database: 'click_analytics'
  });

  await c.connect();

  const res = await c.query(
    "SELECT table_schema, table_name FROM information_schema.tables WHERE table_name LIKE '%certif%' OR table_name LIKE '%issued%'"
  );
  console.log(JSON.stringify(res.rows, null, 2));

  await c.end();
}

run().catch(e => { console.error(e.message); process.exit(1); });
