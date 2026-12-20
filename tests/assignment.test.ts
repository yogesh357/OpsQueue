import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createDatabaseHandle } from "@/lib/db";
import { seedDatabase } from "@/lib/db/seed";
import { computeAssignments } from "@/lib/services/assignment.service";
import {
  createRequestRecord,
  listAgentsWithCapacity,
  listRequestsWithAgent,
  runAssignmentTransaction,
} from "@/lib/services/ops-queue.service";
import type { Agent, RequestRecord } from "@/lib/types";

const tempDirs: string[] = [];

function makeTempDbPath(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ops-queue-test-"));
  tempDirs.push(dir);
  return path.join(dir, "test.db");
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("computeAssignments (pure algorithm)", () => {
  it("assigns a matching request when an eligible agent has capacity", () => {
    const agents: Agent[] = [
      { id: "A1", name: "Anika", skills: ["api"], capacityPoints: 4 },
    ];
    const requests: RequestRecord[] = [
      {
        id: "R1",
        title: "API timeout",
        priority: 1,
        skill: "api",
        effortPoints: 3,
        createdAt: "2026-11-10T09:00:00Z",
        assignedAgentId: null,
        unassignedReason: null,
      },
    ];

    const result = computeAssignments(agents, requests);
    expect(result.assignedCount).toBe(1);
    expect(result.unassigned).toEqual([]);
    expect(result.decisions).toEqual([
      { requestId: "R1", assignedAgentId: "A1", unassignedReason: null },
    ]);
  });

  it("records no_matching_skill when no agent has the required skill", () => {
    const agents: Agent[] = [
      { id: "A1", name: "Anika", skills: ["api", "ui"], capacityPoints: 10 },
    ];
    const requests: RequestRecord[] = [
      {
        id: "R1",
        title: "Security audit",
        priority: 1,
        skill: "security",
        effortPoints: 1,
        createdAt: "2026-11-10T09:00:00Z",
        assignedAgentId: null,
        unassignedReason: null,
      },
    ];

    const result = computeAssignments(agents, requests);
    expect(result.assignedCount).toBe(0);
    expect(result.unassigned).toEqual([{ id: "R1", reason: "no_matching_skill" }]);
  });

  it("records no_capacity when skilled agents lack sufficient remaining capacity", () => {
    const agents: Agent[] = [
      { id: "A1", name: "Anika", skills: ["api"], capacityPoints: 2 },
    ];
    const requests: RequestRecord[] = [
      {
        id: "R1",
        title: "Heavy API task",
        priority: 1,
        skill: "api",
        effortPoints: 3,
        createdAt: "2026-11-10T09:00:00Z",
        assignedAgentId: null,
        unassignedReason: null,
      },
    ];

    const result = computeAssignments(agents, requests);
    expect(result.assignedCount).toBe(0);
    expect(result.unassigned).toEqual([{ id: "R1", reason: "no_capacity" }]);
  });

  it("selects the eligible agent with the highest remaining capacity after assignment", () => {
    const agents: Agent[] = [
      { id: "A1", name: "Anika", skills: ["api"], capacityPoints: 4 },
      { id: "A2", name: "Dev", skills: ["api"], capacityPoints: 7 },
    ];
    const requests: RequestRecord[] = [
      {
        id: "R1",
        title: "API fix",
        priority: 1,
        skill: "api",
        effortPoints: 2,
        createdAt: "2026-11-10T09:00:00Z",
        assignedAgentId: null,
        unassignedReason: null,
      },
    ];

    const result = computeAssignments(agents, requests);
    expect(result.decisions[0].assignedAgentId).toBe("A2");
  });

  it("breaks remaining-capacity ties by lowest agent ID", () => {
    const agents: Agent[] = [
      { id: "A3", name: "Mira", skills: ["data"], capacityPoints: 3 },
      { id: "A2", name: "Dev", skills: ["data"], capacityPoints: 3 },
    ];
    const requests: RequestRecord[] = [
      {
        id: "R1",
        title: "Data cleanup",
        priority: 2,
        skill: "data",
        effortPoints: 1,
        createdAt: "2026-11-10T09:00:00Z",
        assignedAgentId: null,
        unassignedReason: null,
      },
    ];

    const result = computeAssignments(agents, requests);
    expect(result.decisions[0].assignedAgentId).toBe("A2");
  });

  it("orders unassigned requests by priority ASC, createdAt ASC, and ID ASC", () => {
    const agents: Agent[] = [
      { id: "A1", name: "Anika", skills: ["api"], capacityPoints: 4 },
    ];
    const requests: RequestRecord[] = [
      {
        id: "R-LOW",
        title: "Low priority earliest",
        priority: 3,
        skill: "api",
        effortPoints: 2,
        createdAt: "2026-11-10T08:00:00Z",
        assignedAgentId: null,
        unassignedReason: null,
      },
      {
        id: "R-HIGH-LATE",
        title: "High priority later",
        priority: 1,
        skill: "api",
        effortPoints: 2,
        createdAt: "2026-11-10T10:00:00Z",
        assignedAgentId: null,
        unassignedReason: null,
      },
      {
        id: "R-HIGH-B",
        title: "High priority tie B",
        priority: 1,
        skill: "api",
        effortPoints: 2,
        createdAt: "2026-11-10T09:00:00Z",
        assignedAgentId: null,
        unassignedReason: null,
      },
      {
        id: "R-HIGH-A",
        title: "High priority tie A",
        priority: 1,
        skill: "api",
        effortPoints: 2,
        createdAt: "2026-11-10T09:00:00Z",
        assignedAgentId: null,
        unassignedReason: null,
      },
    ];

    const result = computeAssignments(agents, requests);
    // Capacity is 4, so R-HIGH-A (2) and R-HIGH-B (2) win over R-HIGH-LATE and R-LOW.
    expect(result.decisions.map((d) => [d.requestId, d.assignedAgentId, d.unassignedReason])).toEqual([
      ["R-HIGH-A", "A1", null],
      ["R-HIGH-B", "A1", null],
      ["R-HIGH-LATE", null, "no_capacity"],
      ["R-LOW", null, "no_capacity"],
    ]);
  });

  it("consumes remaining capacity across sequential requests and never oversubscribes", () => {
    const agents: Agent[] = [
      { id: "A1", name: "Anika", skills: ["ui"], capacityPoints: 5 },
    ];
    const requests: RequestRecord[] = [
      {
        id: "R1",
        title: "UI task 1",
        priority: 1,
        skill: "ui",
        effortPoints: 3,
        createdAt: "2026-11-10T09:00:00Z",
        assignedAgentId: null,
        unassignedReason: null,
      },
      {
        id: "R2",
        title: "UI task 2",
        priority: 1,
        skill: "ui",
        effortPoints: 3,
        createdAt: "2026-11-10T09:05:00Z",
        assignedAgentId: null,
        unassignedReason: null,
      },
      {
        id: "R3",
        title: "UI task 3",
        priority: 2,
        skill: "ui",
        effortPoints: 2,
        createdAt: "2026-11-10T09:10:00Z",
        assignedAgentId: null,
        unassignedReason: null,
      },
    ];

    const result = computeAssignments(agents, requests);
    expect(result.assignedCount).toBe(2);
    expect(result.decisions).toEqual([
      { requestId: "R1", assignedAgentId: "A1", unassignedReason: null },
      { requestId: "R2", assignedAgentId: null, unassignedReason: "no_capacity" },
      { requestId: "R3", assignedAgentId: "A1", unassignedReason: null },
    ]);
  });

  it("preserves existing assignments and accounts for their used capacity", () => {
    const agents: Agent[] = [
      { id: "A1", name: "Anika", skills: ["api"], capacityPoints: 4 },
    ];
    const requests: RequestRecord[] = [
      {
        id: "R-EXISTING",
        title: "Already assigned",
        priority: 3,
        skill: "api",
        effortPoints: 3,
        createdAt: "2026-11-10T08:00:00Z",
        assignedAgentId: "A1",
        unassignedReason: null,
      },
      {
        id: "R-NEW",
        title: "New high priority",
        priority: 1,
        skill: "api",
        effortPoints: 2,
        createdAt: "2026-11-10T09:00:00Z",
        assignedAgentId: null,
        unassignedReason: null,
      },
    ];

    const result = computeAssignments(agents, requests);
    expect(result.decisions).toEqual([
      { requestId: "R-NEW", assignedAgentId: null, unassignedReason: "no_capacity" },
    ]);
  });

  it("handles empty request queues cleanly", () => {
    const agents: Agent[] = [
      { id: "A1", name: "Anika", skills: ["api"], capacityPoints: 4 },
    ];
    const result = computeAssignments(agents, []);
    expect(result).toEqual({ decisions: [], assignedCount: 0, unassigned: [] });
  });
});

describe("Database persistence, seeding, and transactional assignment", () => {
  it("seeds seed.json exactly once and prevents duplicates on repeated seeding", () => {
    const dbPath = makeTempDbPath();
    const handle = createDatabaseHandle(dbPath);

    try {
      expect(listAgentsWithCapacity(handle)).toHaveLength(3);
      expect(listRequestsWithAgent(handle)).toHaveLength(9);

      const seededAgain = seedDatabase(handle.sqlite);
      expect(seededAgain).toBe(false);
      expect(listAgentsWithCapacity(handle)).toHaveLength(3);
      expect(listRequestsWithAgent(handle)).toHaveLength(9);
    } finally {
      handle.sqlite.close();
    }
  });

  it("assigns supplied seed.json deterministically and stays idempotent on repeat runs", () => {
    const dbPath = makeTempDbPath();
    const handle = createDatabaseHandle(dbPath);

    try {
      const firstRun = runAssignmentTransaction(handle);
      expect(firstRun.assignedCount).toBe(6);
      expect(firstRun.unassigned).toEqual([
        { id: "R105", reason: "no_matching_skill" },
        { id: "R106", reason: "no_capacity" },
        { id: "R108", reason: "no_capacity" },
      ]);

      const requestsAfterFirst = new Map(
        listRequestsWithAgent(handle).map((r) => [r.id, r])
      );
      expect(requestsAfterFirst.get("R101")?.assignedAgentId).toBe("A2");
      expect(requestsAfterFirst.get("R103")?.assignedAgentId).toBe("A3");
      expect(requestsAfterFirst.get("R102")?.assignedAgentId).toBe("A1");
      expect(requestsAfterFirst.get("R107")?.assignedAgentId).toBe("A1");
      expect(requestsAfterFirst.get("R104")?.assignedAgentId).toBe("A2");
      expect(requestsAfterFirst.get("R109")?.assignedAgentId).toBe("A2");

      const agentsAfterFirst = new Map(
        listAgentsWithCapacity(handle).map((a) => [a.id, a])
      );
      expect(agentsAfterFirst.get("A1")?.remainingCapacity).toBe(0);
      expect(agentsAfterFirst.get("A2")?.remainingCapacity).toBe(0);
      expect(agentsAfterFirst.get("A3")?.remainingCapacity).toBe(1);

      const secondRun = runAssignmentTransaction(handle);
      expect(secondRun.assignedCount).toBe(0);
      expect(secondRun.unassigned).toEqual(firstRun.unassigned);
    } finally {
      handle.sqlite.close();
    }
  });

  it("persists created requests and assignments across database restarts", () => {
    const dbPath = makeTempDbPath();
    const firstHandle = createDatabaseHandle(dbPath);

    let createdId: string;
    try {
      runAssignmentTransaction(firstHandle);
      const created = createRequestRecord(firstHandle, {
        title: "Update UI button spacing",
        priority: 3,
        skill: "ui",
        effortPoints: 1,
      });
      createdId = created.id;

      const assignNew = runAssignmentTransaction(firstHandle);
      expect(assignNew.assignedCount).toBe(1);
    } finally {
      firstHandle.sqlite.close();
    }

    // Reopen database from disk to simulate an application restart.
    const secondHandle = createDatabaseHandle(dbPath);
    try {
      const requests = listRequestsWithAgent(secondHandle);
      const found = requests.find((r) => r.id === createdId);
      expect(found).toBeDefined();
      expect(found?.title).toBe("Update UI button spacing");
      expect(found?.assignedAgentId).toBe("A3");
      expect(found?.unassignedReason).toBeNull();

      // Seed rows must not duplicate on restart.
      expect(requests).toHaveLength(10);
      expect(listAgentsWithCapacity(secondHandle)).toHaveLength(3);
    } finally {
      secondHandle.sqlite.close();
    }
  });
});
