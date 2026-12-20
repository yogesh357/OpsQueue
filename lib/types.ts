export const VALID_SKILLS = ["api", "ui", "data", "security"] as const;
export type Skill = (typeof VALID_SKILLS)[number];

export const VALID_PRIORITIES = [1, 2, 3] as const;
export type Priority = (typeof VALID_PRIORITIES)[number];

export const UNASSIGNED_REASONS = ["no_matching_skill", "no_capacity"] as const;
export type UnassignedReason = (typeof UNASSIGNED_REASONS)[number];

export interface Agent {
  id: string;
  name: string;
  skills: Skill[];
  capacityPoints: number;
}

export interface AgentWithCapacity extends Agent {
  usedCapacity: number;
  remainingCapacity: number;
}

export interface RequestRecord {
  id: string;
  title: string;
  priority: Priority;
  skill: Skill;
  effortPoints: number;
  createdAt: string;
  assignedAgentId: string | null;
  unassignedReason: UnassignedReason | null;
}

export interface RequestWithAgent extends RequestRecord {
  assignedAgentName: string | null;
}

export interface UnassignedSummaryItem {
  id: string;
  reason: UnassignedReason;
}

export interface AssignmentRunResult {
  assignedCount: number;
  unassigned: UnassignedSummaryItem[];
}
