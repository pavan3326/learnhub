const { Client } = require("pg");
const c = new Client({ host: "34.46.225.176", port: 5432, database: "click_analytics", user: "postgres", password: "Sheldon@01" });
c.connect().then(() => c.query("SELECT u.id, u.username, u.name, u.role, u.email, ca.console_type FROM learnhub.users u LEFT JOIN learnhub.console_access ca ON u.id = ca.user_id WHERE u.is_active = true ORDER BY u.role, u.username, ca.console_type"))
  .then(r => { r.rows.forEach(u => console.log(u.role + " | " + (u.console_type||"(none)") + " | " + u.username + " | " + u.id + " | " + u.name)); c.end(); });
