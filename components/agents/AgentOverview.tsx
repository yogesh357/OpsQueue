"use client";

import type { AgentWithCapacity } from "@/lib/types";
import { SKILL_LABEL } from "@/lib/format";
import { Users } from "lucide-react";

interface AgentOverviewProps {
  agents: AgentWithCapacity[];
}

export function AgentOverview({ agents }: AgentOverviewProps) {
  return (
    <section aria-labelledby="agents-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <h2 id="agents-heading" className="text-sm font-semibold text-slate-900">
            Agent Capacity Overview
          </h2>
        </div>
        <span className="text-xs text-slate-500">{agents.length} agents</span>
      </div>

      {agents.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 shadow-xs">
          No agents available.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => {
            const utilization =
              agent.capacityPoints > 0
                ? Math.min(100, Math.round((agent.usedCapacity / agent.capacityPoints) * 100))
                : 0;

            return (
              <article
                key={agent.id}
                className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {agent.name}
                    </h3>
                    <p className="font-mono text-xs text-slate-500">{agent.id}</p>
                  </div>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {agent.remainingCapacity} left
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {agent.skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700"
                    >
                      {SKILL_LABEL[skill]}
                    </span>
                  ))}
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>
                      Used <strong className="font-medium text-slate-900">{agent.usedCapacity}</strong> /{" "}
                      {agent.capacityPoints} pts
                    </span>
                    <span className="tabular-nums">{utilization}%</span>
                  </div>
                  <div
                    className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
                    role="progressbar"
                    aria-valuenow={utilization}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${agent.name} capacity utilization`}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        utilization >= 100
                          ? "bg-slate-900"
                          : utilization >= 75
                            ? "bg-amber-500"
                            : "bg-emerald-600"
                      }`}
                      style={{ width: `${utilization}%` }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
