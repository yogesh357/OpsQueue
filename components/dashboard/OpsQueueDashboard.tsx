"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Play,
  Plus,
  X,
} from "lucide-react";
import { AgentOverview } from "@/components/agents/AgentOverview";
import { CreateRequestModal } from "@/components/requests/CreateRequestModal";
import {
  RequestFilters,
  type PriorityFilter,
  type StatusFilter,
} from "@/components/requests/RequestFilters";
import { RequestTable } from "@/components/requests/RequestTable";
import { formatShortReason } from "@/lib/format";
import type {
  AgentWithCapacity,
  AssignmentRunResult,
  RequestWithAgent,
} from "@/lib/types";

export function OpsQueueDashboard() {
  const [agents, setAgents] = useState<AgentWithCapacity[]>([]);
  const [requests, setRequests] = useState<RequestWithAgent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRunningAssignment, setIsRunningAssignment] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [assignmentResult, setAssignmentResult] =
    useState<AssignmentRunResult | null>(null);

  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const loadData = useCallback(async () => {
    setErrorMessage(null);
    const [agentsRes, requestsRes] = await Promise.all([
      fetch("/api/agents", { cache: "no-store" }),
      fetch("/api/requests", { cache: "no-store" }),
    ]);

    if (!agentsRes.ok || !requestsRes.ok) {
      throw new Error("Unable to load queue data from the server.");
    }

    const agentsData = (await agentsRes.json()) as {
      agents: AgentWithCapacity[];
    };
    const requestsData = (await requestsRes.json()) as {
      requests: RequestWithAgent[];
    };

    setAgents(agentsData.agents);
    setRequests(requestsData.requests);
  }, []);

  useEffect(() => {
    let active = true;

    loadData()
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while loading data."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadData]);

  async function handleRunAssignment() {
    setIsRunningAssignment(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/assignments/run", {
        method: "POST",
      });

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          data &&
          typeof data === "object" &&
          "error" in data &&
          typeof data.error === "string"
            ? data.error
            : "Failed to execute automatic assignment.";
        setErrorMessage(message);
        return;
      }

      setAssignmentResult(data as AssignmentRunResult);
      await loadData();
    } catch {
      setErrorMessage(
        "Network error while running assignment. Please try again."
      );
    } finally {
      setIsRunningAssignment(false);
    }
  }

  async function handleRequestCreated() {
    setAssignmentResult(null);
    await loadData();
  }

  const summary = useMemo(() => {
    const totalRequests = requests.length;
    const assignedRequests = requests.filter(
      (r) => r.assignedAgentId !== null
    ).length;
    const unassignedRequests = totalRequests - assignedRequests;
    const totalRemainingCapacity = agents.reduce(
      (acc, agent) => acc + agent.remainingCapacity,
      0
    );

    return {
      totalRequests,
      assignedRequests,
      unassignedRequests,
      totalRemainingCapacity,
    };
  }, [agents, requests]);

  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      if (
        priorityFilter !== "all" &&
        req.priority !== Number(priorityFilter)
      ) {
        return false;
      }
      if (statusFilter === "assigned" && req.assignedAgentId === null) {
        return false;
      }
      if (statusFilter === "unassigned" && req.assignedAgentId !== null) {
        return false;
      }
      return true;
    });
  }, [requests, priorityFilter, statusFilter]);

  const hasActiveFilters = priorityFilter !== "all" || statusFilter !== "all";

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Ops Queue
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Operational request management and automatic agent assignment
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Request
            </button>
            <button
              type="button"
              onClick={handleRunAssignment}
              disabled={isRunningAssignment || isLoading}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-slate-900 px-3.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isRunningAssignment ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isRunningAssignment ? "Assigning..." : "Run Assignment"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label="Dismiss error"
              className="rounded p-0.5 text-red-500 hover:bg-red-100 hover:text-red-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {assignmentResult && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-medium">
                  Assignment complete: {assignmentResult.assignedCount} request
                  {assignmentResult.assignedCount === 1 ? "" : "s"} newly
                  assigned.
                </p>
                {assignmentResult.unassigned.length > 0 ? (
                  <p className="text-xs text-emerald-800">
                    Remaining unassigned ({assignmentResult.unassigned.length}):{" "}
                    {assignmentResult.unassigned
                      .map((item) => `${item.id} (${formatShortReason(item.reason)})`)
                      .join(", ")}
                  </p>
                ) : (
                  <p className="text-xs text-emerald-800">
                    All pending requests have been assigned.
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAssignmentResult(null)}
              aria-label="Dismiss assignment result"
              className="rounded p-0.5 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-800"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center rounded-lg border border-slate-200 bg-white py-20 text-sm text-slate-500 shadow-xs">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            Loading operational queue...
          </div>
        ) : (
          <>
            <section
              aria-label="Queue summary metrics"
              className="grid grid-cols-2 gap-4 lg:grid-cols-4"
            >
              <SummaryCard
                label="Total Requests"
                value={summary.totalRequests}
              />
              <SummaryCard
                label="Assigned Requests"
                value={summary.assignedRequests}
                tone="emerald"
              />
              <SummaryCard
                label="Unassigned Requests"
                value={summary.unassignedRequests}
                tone="amber"
              />
              <SummaryCard
                label="Remaining Capacity"
                value={`${summary.totalRemainingCapacity} pts`}
              />
            </section>

            <AgentOverview agents={agents} />

            <section aria-labelledby="requests-heading" className="space-y-3">
              <div className="flex items-center gap-2">
                <ClipboardList
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
                <h2
                  id="requests-heading"
                  className="text-sm font-semibold text-slate-900"
                >
                  Request Queue
                </h2>
              </div>

              <RequestFilters
                priorityFilter={priorityFilter}
                statusFilter={statusFilter}
                onPriorityChange={setPriorityFilter}
                onStatusChange={setStatusFilter}
                onReset={() => {
                  setPriorityFilter("all");
                  setStatusFilter("all");
                }}
                totalCount={requests.length}
                filteredCount={filteredRequests.length}
              />

              <RequestTable
                requests={filteredRequests}
                hasFilters={hasActiveFilters}
              />
            </section>
          </>
        )}
      </main>

      <CreateRequestModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreated={handleRequestCreated}
      />
    </div>
  );
}

interface SummaryCardProps {
  label: string;
  value: number | string;
  tone?: "default" | "emerald" | "amber";
}

function SummaryCard({ label, value, tone = "default" }: SummaryCardProps) {
  const valueClass =
    tone === "emerald"
      ? "text-emerald-700"
      : tone === "amber"
        ? "text-amber-700"
        : "text-slate-900";

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-4 shadow-xs">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${valueClass}`}>
        {value}
      </p>
    </div>
  );
}
