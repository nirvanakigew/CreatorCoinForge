
import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "@shared/schema";

const sqlite = new Database("sqlite.db");
export const db = drizzle(sqlite, { schema });

// Auto-migrate on startup
try {
  migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Database migrations completed successfully");
} catch (error) {
  console.log("Migration not needed or failed:", error.message);
  // Continue without failing the application
}
