import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "@/lib/db/schema";
import { seedDatabase } from "@/lib/db/seed";

export type OpsDatabase = BetterSQLite3Database<typeof schema>;

export interface DatabaseHandle {
  sqlite: Database.Database;
  db: OpsDatabase;
}

// Vercel serverless filesystems are read-only except for os.tmpdir() (/tmp).
// ponytail: /tmp is ephemeral on serverless; use a hosted DB (Turso/LibSQL or Postgres) for durable Vercel persistence.
const DEFAULT_DB_PATH = process.env.VERCEL
  ? path.join(os.tmpdir(), "ops-queue.db")
  : path.resolve(process.cwd(), "data", "ops-queue.db");

function ensureSchema(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      skills TEXT NOT NULL,
      capacity_points INTEGER NOT NULL CHECK (capacity_points >= 0)
    );

    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      priority INTEGER NOT NULL CHECK (priority IN (1, 2, 3)),
      skill TEXT NOT NULL CHECK (skill IN ('api', 'ui', 'data', 'security')),
      effort_points INTEGER NOT NULL CHECK (effort_points BETWEEN 1 AND 5),
      created_at TEXT NOT NULL,
      assigned_agent_id TEXT REFERENCES agents(id),
      unassigned_reason TEXT CHECK (unassigned_reason IS NULL OR unassigned_reason IN ('no_matching_skill', 'no_capacity'))
    );

    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);
}

export function createDatabaseHandle(dbPath?: string, seedFilePath?: string): DatabaseHandle {
  const targetPath = dbPath ?? process.env.DATABASE_URL ?? DEFAULT_DB_PATH;

  if (targetPath !== ":memory:") {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const sqlite = new Database(targetPath);
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");

  if (targetPath !== ":memory:") {
    sqlite.pragma("journal_mode = WAL");
  }

  ensureSchema(sqlite);
  seedDatabase(sqlite, seedFilePath);

  const db = drizzle(sqlite, { schema });
  return { sqlite, db };
}

// Reuse a single connection across Next.js hot reloads in development.
const globalForDb = globalThis as typeof globalThis & {
  __opsQueueDbHandle?: DatabaseHandle;
};

export function getDatabaseHandle(): DatabaseHandle {
  if (!globalForDb.__opsQueueDbHandle) {
    globalForDb.__opsQueueDbHandle = createDatabaseHandle();
  }
  return globalForDb.__opsQueueDbHandle;
}
