import fs from "node:fs";
import type Database from "better-sqlite3";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { agents, appMeta, requests } from "@/lib/db/schema";
import { seedDataSchema } from "@/lib/validation/request.schema";
import defaultSeedData from "@/seed.json";

const SEED_META_KEY = "initial_seed_completed";

export function loadSeedFile(seedFilePath?: string) {
  if (!seedFilePath) {
    // Static import guarantees seed.json is bundled in serverless deployments (e.g. Vercel).
    return seedDataSchema.parse(defaultSeedData);
  }
  const raw = fs.readFileSync(seedFilePath, "utf-8");
  const parsed: unknown = JSON.parse(raw);
  return seedDataSchema.parse(parsed);
}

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
