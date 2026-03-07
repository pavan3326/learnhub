import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

// Build connection string from explicit environment variables for external database
// This ensures we connect to the external PostgreSQL, not Replit's internal database
const externalHost = process.env.DATABASE_HOST;
const externalPort = process.env.DATABASE_PORT || "5432";
const externalDb = process.env.DATABASE_NAME;
const externalUser = process.env.DATABASE_USERNAME;
const externalPassword = process.env.DATABASE_PASSWORD;
const externalSchema = process.env.DATABASE_SCHEMA || "learnhub";

// Use external database if credentials are provided, otherwise fall back to DATABASE_URL
let connectionString: string;
if (externalHost && externalDb && externalUser && externalPassword) {
  // Encode password for special characters
  const encodedPassword = encodeURIComponent(externalPassword);
  connectionString = `postgresql://${externalUser}:${encodedPassword}@${externalHost}:${externalPort}/${externalDb}`;
  console.log(`Connecting to EXTERNAL database: ${externalHost}:${externalPort}/${externalDb} (schema: ${externalSchema})`);
} else {
  connectionString = process.env.DATABASE_URL || "";
  console.log(`Connecting to Replit database (DATABASE_URL)`);
}

const pool = new Pool({
  connectionString,
  options: `-c search_path=${externalSchema},public`,
  max: 50,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on("error", (err) => {
  console.error("Unexpected database error:", err);
});

export const db = drizzle(pool, { schema });

export async function testConnection(): Promise<boolean> {
  try {
    const client = await pool.connect();
    await client.query("SELECT 1");
    client.release();
    console.log("Database connection successful");
    return true;
  } catch (error) {
    console.error("Database connection failed:", error);
    return false;
  }
}

export { pool };
