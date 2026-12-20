"use client";

import { RotateCcw } from "lucide-react";

export type PriorityFilter = "all" | "1" | "2" | "3";
export type StatusFilter = "all" | "assigned" | "unassigned";

interface RequestFiltersProps {
  priorityFilter: PriorityFilter;
  statusFilter: StatusFilter;
  onPriorityChange: (value: PriorityFilter) => void;
  onStatusChange: (value: StatusFilter) => void;
  onReset: () => void;
  totalCount: number;
  filteredCount: number;
}

export function RequestFilters({
  priorityFilter,
  statusFilter,
  onPriorityChange,
  onStatusChange,
  onReset,
  totalCount,
  filteredCount,
}: RequestFiltersProps) {
  const hasActiveFilter = priorityFilter !== "all" || statusFilter !== "all";

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="filter-priority"
            className="text-xs font-medium text-slate-600"
          >
            Priority
          </label>
          <select
            id="filter-priority"
            value={priorityFilter}
            onChange={(e) => onPriorityChange(e.target.value as PriorityFilter)}
            className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          >
            <option value="all">All priorities</option>
            <option value="1">High</option>
            <option value="2">Medium</option>
            <option value="3">Low</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="filter-status"
            className="text-xs font-medium text-slate-600"
          >
            Assignment status
          </label>
          <select
            id="filter-status"
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value as StatusFilter)}
            className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          >
            <option value="all">All statuses</option>
            <option value="assigned">Assigned</option>
            <option value="unassigned">Unassigned</option>
          </select>
        </div>

        <button
          type="button"
          onClick={onReset}
          disabled={!hasActiveFilter}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      <p className="text-xs text-slate-500">
        Showing <strong className="font-medium text-slate-900">{filteredCount}</strong> of{" "}
        {totalCount} requests
      </p>
    </div>
  );
}
