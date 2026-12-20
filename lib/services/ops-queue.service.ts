import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import type { DatabaseHandle } from "@/lib/db";
import { agents as agentsTable, requests as requestsTable } from "@/lib/db/schema";
import { computeAssignments } from "@/lib/services/assignment.service";
import {
  VALID_SKILLS,
  type Agent,
  type AgentWithCapacity,
  type AssignmentRunResult,
  type Priority,
  type RequestRecord,
  type RequestWithAgent,
  type Skill,
  type UnassignedReason,
} from "@/lib/types";
import type { CreateRequestInput } from "@/lib/validation/request.schema";

function parseSkills(raw: string): Skill[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is Skill =>
      VALID_SKILLS.includes(item as Skill)
    );
  } catch {
    return [];
  }
}

function toAgent(row: typeof agentsTable.$inferSelect): Agent {
  return {
    id: row.id,
    name: row.name,
    skills: parseSkills(row.skills),
    capacityPoints: row.capacityPoints,
  };
}

function toRequestRecord(row: typeof requestsTable.$inferSelect): RequestRecord {
  return {
    id: row.id,
    title: row.title,
    priority: row.priority as Priority,
    skill: row.skill as Skill,
    effortPoints: row.effortPoints,
    createdAt: row.createdAt,
    assignedAgentId: row.assignedAgentId,
    unassignedReason: row.unassignedReason as UnassignedReason | null,
  };
}

function generateRequestId(): string {
  return `R-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

export function listAgentsWithCapacity(handle: DatabaseHandle): AgentWithCapacity[] {
  const agentRows = handle.db.select().from(agentsTable).all();
  const requestRows = handle.db.select().from(requestsTable).all();

  const usedByAgent = new Map<string, number>();
  for (const req of requestRows) {
    if (req.assignedAgentId !== null) {
      usedByAgent.set(
        req.assignedAgentId,
        (usedByAgent.get(req.assignedAgentId) ?? 0) + req.effortPoints
      );
    }
  }

  return agentRows
    .map(toAgent)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((agent) => {
      const usedCapacity = usedByAgent.get(agent.id) ?? 0;
      return {
        ...agent,
        usedCapacity,
        remainingCapacity: agent.capacityPoints - usedCapacity,
      };
    });
}

export function listRequestsWithAgent(handle: DatabaseHandle): RequestWithAgent[] {
  const agentRows = handle.db.select().from(agentsTable).all();
  const requestRows = handle.db.select().from(requestsTable).all();

  const agentNameById = new Map<string, string>();
  for (const agent of agentRows) {
    agentNameById.set(agent.id, agent.name);
  }

  return requestRows
    .map(toRequestRecord)
    .sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      const timeDiff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
      if (Number.isFinite(timeDiff) && timeDiff !== 0) return timeDiff;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    })
    .map((req) => ({
      ...req,
      assignedAgentName: req.assignedAgentId
        ? agentNameById.get(req.assignedAgentId) ?? null
        : null,
    }));
}

export function createRequestRecord(
  handle: DatabaseHandle,
  input: CreateRequestInput
): RequestWithAgent {
  const newRecord: RequestRecord = {
    id: generateRequestId(),
    title: input.title,
    priority: input.priority,
    skill: input.skill,
    effortPoints: input.effortPoints,
    createdAt: new Date().toISOString(),
    assignedAgentId: null,
    unassignedReason: null,
  };

  handle.db.insert(requestsTable).values(newRecord).run();

  return {
    ...newRecord,
    assignedAgentName: null,
  };
}

/**
 * Executes automatic assignment inside an IMMEDIATE SQLite transaction.
 * Overlapping runs are serialized by SQLite write locking so capacity can never be oversubscribed.
 */
export function runAssignmentTransaction(handle: DatabaseHandle): AssignmentRunResult {
  const execute = handle.sqlite.transaction(() => {
    const agentList = handle.db.select().from(agentsTable).all().map(toAgent);
    const requestList = handle.db.select().from(requestsTable).all().map(toRequestRecord);

    const result = computeAssignments(agentList, requestList);

    for (const decision of result.decisions) {
      handle.db
        .update(requestsTable)
        .set({
          assignedAgentId: decision.assignedAgentId,
          unassignedReason: decision.unassignedReason,
        })
        .where(eq(requestsTable.id, decision.requestId))
        .run();
    }

    return {
      assignedCount: result.assignedCount,
      unassigned: result.unassigned,
    };
  });

  // ponytail: SQLite BEGIN IMMEDIATE serializes concurrent writers; swap to advisory locks or SELECT FOR UPDATE if migrating to Postgres.
  return execute.immediate();
}
