"use client";

import type { RequestWithAgent } from "@/lib/types";
import {
  PRIORITY_BADGE_CLASS,
  PRIORITY_LABEL,
  SKILL_LABEL,
  formatCreatedDate,
  formatUnassignedReason,
} from "@/lib/format";

interface RequestTableProps {
  requests: RequestWithAgent[];
  hasFilters: boolean;
}

export function RequestTable({ requests, hasFilters }: RequestTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <tr>
              <th scope="col" className="whitespace-nowrap px-4 py-3">
                ID
              </th>
              <th scope="col" className="px-4 py-3">
                Title
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3">
                Priority
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3">
                Skill
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3">
                Effort
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3">
                Assigned Agent
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3">
                Status
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3">
                Unassigned Reason
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3">
                Created
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {requests.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="px-4 py-10 text-center text-sm text-slate-500"
                >
                  {hasFilters
                    ? "No requests match the active filters."
                    : "No operational requests yet. Click Add Request to create one."}
                </td>
              </tr>
            ) : (
              requests.map((req) => {
                const isAssigned = req.assignedAgentId !== null;
                return (
                  <tr
                    key={req.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-medium text-slate-700">
                      {req.id}
                    </td>
                    <td className="min-w-[200px] px-4 py-3 font-medium text-slate-900">
                      {req.title}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${PRIORITY_BADGE_CLASS[req.priority]}`}
                      >
                        {PRIORITY_LABEL[req.priority]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {SKILL_LABEL[req.skill]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-slate-700">
                      {req.effortPoints} pt{req.effortPoints === 1 ? "" : "s"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                      {isAssigned ? (
                        <span>
                          <strong className="font-medium text-slate-900">
                            {req.assignedAgentName ?? req.assignedAgentId}
                          </strong>{" "}
                          <span className="font-mono text-xs text-slate-500">
                            ({req.assignedAgentId})
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {isAssigned ? (
                        <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                          Assigned
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20">
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {formatUnassignedReason(
                        req.assignedAgentId,
                        req.unassignedReason
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                      {formatCreatedDate(req.createdAt)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
