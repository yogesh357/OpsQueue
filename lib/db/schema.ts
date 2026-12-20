import { sql } from "drizzle-orm";
import { check, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const agents = sqliteTable(
  "agents",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    skills: text("skills").notNull(),
    capacityPoints: integer("capacity_points").notNull(),
  },
  (table) => [check("agents_capacity_non_negative", sql`${table.capacityPoints} >= 0`)]
);

export const requests = sqliteTable(
  "requests",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    priority: integer("priority").notNull(),
    skill: text("skill").notNull(),
    effortPoints: integer("effort_points").notNull(),
    createdAt: text("created_at").notNull(),
    assignedAgentId: text("assigned_agent_id").references(() => agents.id),
    unassignedReason: text("unassigned_reason"),
  },
  (table) => [
    check("requests_priority_valid", sql`${table.priority} IN (1, 2, 3)`),
    check("requests_skill_valid", sql`${table.skill} IN ('api', 'ui', 'data', 'security')`),
    check("requests_effort_valid", sql`${table.effortPoints} BETWEEN 1 AND 5`),
    check(
      "requests_unassigned_reason_valid",
      sql`${table.unassignedReason} IS NULL OR ${table.unassignedReason} IN ('no_matching_skill', 'no_capacity')`
    ),
  ]
);

export const appMeta = sqliteTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
