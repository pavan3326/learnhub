const { Client } = require("pg");
const fs = require("fs");

async function main() {
  const client = new Client({
    host: "34.46.225.176",
    port: 5432,
    user: "postgres",
    password: "Sheldon@01",
    database: "click_analytics",
  });
  await client.connect();
  console.log("Connected to database");

  const sql = fs.readFileSync("./migrations/0011_feedback_system.sql", "utf8");
  
  try {
    await client.query(sql);
    console.log("Migration 0011_feedback_system.sql executed successfully");
  } catch (err) {
    console.error("Migration error:", err.message);
  } finally {
    await client.end();
    console.log("Disconnected");
  }
}

main();
