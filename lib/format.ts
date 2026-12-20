import type { Priority, Skill, UnassignedReason } from "@/lib/types";

export const PRIORITY_LABEL: Record<Priority, string> = {
  1: "High",
  2: "Medium",
  3: "Low",
};

export const PRIORITY_BADGE_CLASS: Record<Priority, string> = {
  1: "bg-red-50 text-red-700 ring-red-600/20",
  2: "bg-amber-50 text-amber-700 ring-amber-600/20",
  3: "bg-slate-100 text-slate-700 ring-slate-500/20",
};

export const SKILL_LABEL: Record<Skill, string> = {
  api: "API",
  ui: "UI",
  data: "Data",
  security: "Security",
};

export function formatUnassignedReason(
  assignedAgentId: string | null,
  reason: UnassignedReason | null
): string {
  if (assignedAgentId !== null) return "—";
  if (reason === "no_matching_skill") return "No matching skill";
  if (reason === "no_capacity") return "Insufficient capacity";
  return "Pending assignment";
}

export function formatShortReason(reason: UnassignedReason): string {
  return reason === "no_matching_skill"
    ? "No matching skill"
    : "Insufficient capacity";
}

export function formatCreatedDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
