const { Client } = require("pg");
const fs = require("fs");
const path = require("path");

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

  try {
    const sql = fs.readFileSync(
      path.join(__dirname, "migrations", "0035_practical_tech_tips.sql"),
      "utf8"
    );
    await client.query("SET search_path TO learnhub");
    await client.query(sql);
    console.log("Practical tech tips seed executed successfully");

    const check = await client.query(
      "SELECT category, COUNT(*) as count FROM learnhub.cms_tips WHERE status = 'published' GROUP BY category ORDER BY category"
    );
    console.log("\nSeeded tips by category:");
    check.rows.forEach((r) => console.log(`  ${r.category}: ${r.count}`));

    const total = await client.query(
      "SELECT COUNT(*) as count FROM learnhub.cms_tips WHERE status = 'published'"
    );
    console.log(`\nTotal published tips: ${total.rows[0].count}`);
  } catch (err) {
    console.error("Seed error:", err.message);
  } finally {
    await client.end();
    console.log("Disconnected");
  }
}

main();
