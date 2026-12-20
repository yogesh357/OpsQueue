import fs from "node:fs";
import path from "node:path";
import type Database from "better-sqlite3";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { agents, appMeta, requests } from "@/lib/db/schema";
import { seedDataSchema } from "@/lib/validation/request.schema";

const SEED_META_KEY = "initial_seed_completed";

export function loadSeedFile(seedFilePath?: string) {
  const resolvedPath = seedFilePath ?? path.resolve(process.cwd(), "seed.json");
  const raw = fs.readFileSync(resolvedPath, "utf-8");
  const parsed: unknown = JSON.parse(raw);
  return seedDataSchema.parse(parsed);
}

/**
 * Seeds the database exactly once on initial setup.
 * Safe to invoke repeatedly or concurrently because it runs inside an immediate transaction
 * and guards with both a metadata flag and ON CONFLICT DO NOTHING.
 */
export function seedDatabase(sqlite: Database.Database, seedFilePath?: string): boolean {
  const db = drizzle(sqlite);

  const runSeed = sqlite.transaction(() => {
    const marker = db
      .select({ value: appMeta.value })
      .from(appMeta)
      .where(eq(appMeta.key, SEED_META_KEY))
      .get();

    if (marker) {
      return false;
    }

    const existingAgentCount = db.select({ id: agents.id }).from(agents).all().length;
    const existingRequestCount = db.select({ id: requests.id }).from(requests).all().length;

    // If data already exists (e.g. from an earlier run), record the marker and skip seeding.
    if (existingAgentCount > 0 || existingRequestCount > 0) {
      db.insert(appMeta)
        .values({ key: SEED_META_KEY, value: new Date().toISOString() })
        .onConflictDoNothing()
        .run();
      return false;
    }

    const seed = loadSeedFile(seedFilePath);

    for (const agent of seed.agents) {
      db.insert(agents)
        .values({
          id: agent.id,
          name: agent.name,
          skills: JSON.stringify(agent.skills),
          capacityPoints: agent.capacityPoints,
        })
        .onConflictDoNothing()
        .run();
    }

    for (const req of seed.requests) {
      db.insert(requests)
        .values({
          id: req.id,
          title: req.title,
          priority: req.priority,
          skill: req.skill,
          effortPoints: req.effortPoints,
          createdAt: req.createdAt,
          assignedAgentId: null,
          unassignedReason: null,
        })
        .onConflictDoNothing()
        .run();
    }

    db.insert(appMeta)
      .values({ key: SEED_META_KEY, value: new Date().toISOString() })
      .onConflictDoNothing()
      .run();

    return true;
  });

  return runSeed.immediate();
}
