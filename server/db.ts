import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

// Use external database if configured, otherwise fall back to DATABASE_URL
const useExternalDb = process.env.DATABASE_HOST && process.env.DATABASE_HOST !== 'helium';

const pool = useExternalDb 
  ? new Pool({
      host: process.env.DATABASE_HOST,
      port: parseInt(process.env.DATABASE_PORT || "5432"),
      database: process.env.DATABASE_NAME,
      user: process.env.DATABASE_USERNAME,
      password: process.env.DATABASE_PASSWORD,
      ssl: false,
    })
  : new Pool({
      connectionString: process.env.DATABASE_URL,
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
