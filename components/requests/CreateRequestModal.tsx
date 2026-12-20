"use client";

import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { VALID_SKILLS, type Priority, type Skill } from "@/lib/types";
import { SKILL_LABEL } from "@/lib/format";
import { createRequestSchema } from "@/lib/validation/request.schema";

interface CreateRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => Promise<void>;
}

interface FieldErrors {
  title?: string;
  priority?: string;
  skill?: string;
  effortPoints?: string;
}

export function CreateRequestModal({
  isOpen,
  onClose,
  onCreated,
}: CreateRequestModalProps) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<string>("2");
  const [skill, setSkill] = useState<string>("api");
  const [effortPoints, setEffortPoints] = useState<string>("2");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  function resetForm() {
    setTitle("");
    setPriority("2");
    setSkill("api");
    setEffortPoints("2");
    setFieldErrors({});
    setFormError(null);
  }

  function handleCancel() {
    if (isSubmitting) return;
    resetForm();
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const payload = {
      title,
      priority: Number(priority) as Priority,
      skill: skill as Skill,
      effortPoints: Number(effortPoints),
    };

    const parsed = createRequestSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FieldErrors;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        if (
          data &&
          typeof data === "object" &&
          "fieldErrors" in data &&
          data.fieldErrors &&
          typeof data.fieldErrors === "object"
        ) {
          setFieldErrors(data.fieldErrors as FieldErrors);
        }
        const message =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "Failed to create request.";
        setFormError(message);
        return;
      }

      await onCreated();
      resetForm();
      onClose();
    } catch {
      setFormError("Network error while creating the request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-request-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2
            id="create-request-title"
            className="text-base font-semibold text-slate-900"
          >
            Create Request
          </h2>
          <button
            type="button"
            onClick={handleCancel}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="request-title"
              className="block text-sm font-medium text-slate-700"
            >
              Title
            </label>
            <input
              id="request-title"
              name="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Fix checkout timeout"
              autoFocus
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={fieldErrors.title ? "title-error" : undefined}
              className="mt-1 block h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
            {fieldErrors.title && (
              <p id="title-error" className="mt-1 text-xs text-red-600">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="request-priority"
                className="block text-sm font-medium text-slate-700"
              >
                Priority
              </label>
              <select
                id="request-priority"
                name="priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                aria-invalid={Boolean(fieldErrors.priority)}
                className="mt-1 block h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                <option value="1">1 — High</option>
                <option value="2">2 — Medium</option>
                <option value="3">3 — Low</option>
              </select>
              {fieldErrors.priority && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.priority}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="request-skill"
                className="block text-sm font-medium text-slate-700"
              >
                Required skill
              </label>
              <select
                id="request-skill"
                name="skill"
                value={skill}
                onChange={(e) => setSkill(e.target.value)}
                aria-invalid={Boolean(fieldErrors.skill)}
                className="mt-1 block h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                {VALID_SKILLS.map((s) => (
                  <option key={s} value={s}>
                    {SKILL_LABEL[s]}
                  </option>
                ))}
              </select>
              {fieldErrors.skill && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.skill}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="request-effort"
              className="block text-sm font-medium text-slate-700"
            >
              Effort points (1–5)
            </label>
            <input
              id="request-effort"
              name="effortPoints"
              type="number"
              min={1}
              max={5}
              step={1}
              value={effortPoints}
              onChange={(e) => setEffortPoints(e.target.value)}
              aria-invalid={Boolean(fieldErrors.effortPoints)}
              aria-describedby={
                fieldErrors.effortPoints ? "effort-error" : undefined
              }
              className="mt-1 block h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
            {fieldErrors.effortPoints && (
              <p id="effort-error" className="mt-1 text-xs text-red-600">
                {fieldErrors.effortPoints}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handleCancel}
              disabled={isSubmitting}
              className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-9 items-center rounded-md bg-slate-900 px-3.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Creating..." : "Create Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
