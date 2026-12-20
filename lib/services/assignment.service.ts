import type {
  Agent,
  RequestRecord,
  UnassignedReason,
  UnassignedSummaryItem,
} from "@/lib/types";

export interface RequestAssignmentDecision {
  requestId: string;
  assignedAgentId: string | null;
  unassignedReason: UnassignedReason | null;
}

export interface AssignmentComputationResult {
  decisions: RequestAssignmentDecision[];
  assignedCount: number;
  unassigned: UnassignedSummaryItem[];
}

function compareStrings(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function compareCreatedAt(a: string, b: string): number {
  const timeA = Date.parse(a);
  const timeB = Date.parse(b);

  if (Number.isFinite(timeA) && Number.isFinite(timeB) && timeA !== timeB) {
    return timeA - timeB;
  }

  return compareStrings(a, b);
}

/**
 * Pure, deterministic assignment algorithm.
 *
 * Rules:
 * 1. Process only currently unassigned requests; never alter existing assignments.
 * 2. Sort unassigned requests by priority ASC, createdAt ASC, id ASC.
 * 3. Calculate each agent's remaining capacity from all existing assignments.
 * 4. Filter to agents possessing the required skill; if none -> 'no_matching_skill'.
 * 5. Exclude agents whose remaining capacity < request.effortPoints; if none -> 'no_capacity'.
 * 6. Pick the eligible agent with the highest remaining capacity after assignment;
 *    tie-break by lowest agent ID (lexicographic code-unit order).
 * 7. Decrement the chosen agent's remaining capacity immediately before the next request.
 */
export function computeAssignments(
  agents: readonly Agent[],
  requests: readonly RequestRecord[]
): AssignmentComputationResult {
  const remainingCapacityByAgent = new Map<string, number>();

  for (const agent of agents) {
    remainingCapacityByAgent.set(agent.id, agent.capacityPoints);
  }

  // Subtract effort from all already-assigned requests first so existing assignments stay intact.
  for (const req of requests) {
    if (req.assignedAgentId !== null) {
      const current = remainingCapacityByAgent.get(req.assignedAgentId);
      if (current !== undefined) {
        remainingCapacityByAgent.set(req.assignedAgentId, current - req.effortPoints);
      }
    }
  }

  const unassignedRequests = requests
    .filter((req) => req.assignedAgentId === null)
    .sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      const dateDiff = compareCreatedAt(a.createdAt, b.createdAt);
      if (dateDiff !== 0) return dateDiff;
      return compareStrings(a.id, b.id);
    });

  const decisions: RequestAssignmentDecision[] = [];
  const unassigned: UnassignedSummaryItem[] = [];
  let assignedCount = 0;

  for (const req of unassignedRequests) {
    const skilledAgents = agents.filter((agent) => agent.skills.includes(req.skill));

    if (skilledAgents.length === 0) {
      decisions.push({
        requestId: req.id,
        assignedAgentId: null,
        unassignedReason: "no_matching_skill",
      });
      unassigned.push({ id: req.id, reason: "no_matching_skill" });
      continue;
    }

    const eligibleAgents = skilledAgents.filter((agent) => {
      const remaining = remainingCapacityByAgent.get(agent.id) ?? 0;
      return remaining >= req.effortPoints;
    });

    if (eligibleAgents.length === 0) {
      decisions.push({
        requestId: req.id,
        assignedAgentId: null,
        unassignedReason: "no_capacity",
      });
      unassigned.push({ id: req.id, reason: "no_capacity" });
      continue;
    }

    // Choose the agent with the highest remaining capacity after assignment; tie-break by lowest ID.
    let selectedAgent = eligibleAgents[0];
    let bestRemainingAfter =
      (remainingCapacityByAgent.get(selectedAgent.id) ?? 0) - req.effortPoints;

    for (let i = 1; i < eligibleAgents.length; i += 1) {
      const candidate = eligibleAgents[i];
      const candidateRemainingAfter =
        (remainingCapacityByAgent.get(candidate.id) ?? 0) - req.effortPoints;

      if (
        candidateRemainingAfter > bestRemainingAfter ||
        (candidateRemainingAfter === bestRemainingAfter &&
          compareStrings(candidate.id, selectedAgent.id) < 0)
      ) {
        selectedAgent = candidate;
        bestRemainingAfter = candidateRemainingAfter;
      }
    }

    remainingCapacityByAgent.set(selectedAgent.id, bestRemainingAfter);
    assignedCount += 1;

    decisions.push({
      requestId: req.id,
      assignedAgentId: selectedAgent.id,
      unassignedReason: null,
    });
  }

  return { decisions, assignedCount, unassigned };
}
