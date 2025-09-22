
import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { migrate } from "drizzle-orm/neon-http/migrator";
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is required");
}

const sql = neon(process.env.DATABASE_URL);
export const db = drizzle(sql, { schema });

// Auto-migrate on startup
async function migrateDatabase() {
  try {
    await migrate(db, { migrationsFolder: "./migrations" });
    console.log("Database migrations completed successfully");
  } catch (error: any) {
    console.log("Migration not needed or failed:", error.message);
    // Continue without failing the application
  }
}

migrateDatabase();
