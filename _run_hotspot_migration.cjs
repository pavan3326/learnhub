const { Client } = require("pg");
async function run() {
  const client = new Client({
    host: "34.46.225.176",
    port: 5432,
    user: "postgres",
    password: "Sheldon@01",
    database: "click_analytics",
  });
  await client.connect();
  const sql = `
    ALTER TABLE learnhub.simulation_hotspots
      ALTER COLUMN x_percent TYPE real USING x_percent::real,
      ALTER COLUMN y_percent TYPE real USING y_percent::real,
      ALTER COLUMN width_percent TYPE real USING width_percent::real,
      ALTER COLUMN height_percent TYPE real USING height_percent::real;
  `;
  try {
    await client.query(sql);
    console.log("Migration successful: hotspot columns changed to real");
  } catch (err) {
    console.error("Migration error:", err.message);
  }
  await client.end();
}
run();
