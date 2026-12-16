"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api/client";
import type { JobRef, JobTask } from "@/lib/api/types";
import { daysUntil, dueLabel, todayYmd, useHydrated } from "@/lib/jobs/dates";
import { cn } from "@/lib/utils";

export type TaskWithJob = JobTask & { job?: JobRef | null };

/**
 * A checklist backed by /api/tasks. Used on a job (applicationId set) and on
 * Today (showJob, across every job). Changes apply optimistically.
 */
export function TaskList({
  tasks,
  applicationId,
  onTasks,
  onChange,
  empty,
  showJob = false,
  hideDone = false,
}: {
  tasks: TaskWithJob[];
  applicationId?: string;
  onTasks: (next: TaskWithJob[]) => void;
  onChange?: () => void | Promise<void>;
  empty: string;
  showJob?: boolean;
  hideDone?: boolean;
}) {
  const hydrated = useHydrated();
  const today = hydrated ? todayYmd() : null;
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [adding, setAdding] = useState(false);

  const open = tasks
    .filter((t) => !t.done_at)
    .sort((a, b) => (a.due_on ?? "9999").localeCompare(b.due_on ?? "9999") || a.created_at.localeCompare(b.created_at));
  const done = hideDone ? [] : tasks.filter((t) => t.done_at).sort((a, b) => (b.done_at ?? "").localeCompare(a.done_at ?? ""));

  async function add(ev: React.FormEvent) {
    ev.preventDefault();
    const t = title.trim();
    if (!t) return;
    setAdding(true);
    try {
      const created = await api<JobTask>("/api/tasks", {
        method: "POST",
        json: { title: t, due_on: due || null, application_id: applicationId ?? null },
      });
      onTasks([...tasks, created]);
      setTitle("");
      setDue("");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't add the task.");
    } finally {
      setAdding(false);
    }
  }

  async function toggle(t: TaskWithJob) {
    const next = !t.done_at;
    onTasks(tasks.map((x) => (x.id === t.id ? { ...x, done_at: next ? new Date().toISOString() : null } : x)));
    try {
      await api(`/api/tasks/${t.id}`, { method: "PATCH", json: { done: next } });
      await onChange?.();
    } catch (err) {
      onTasks(tasks);
      toast.error(err instanceof ApiError ? err.message : "Couldn't update the task.");
    }
  }

  async function remove(t: TaskWithJob) {
    onTasks(tasks.filter((x) => x.id !== t.id));
    try {
      await api(`/api/tasks/${t.id}`, { method: "DELETE" });
    } catch (err) {
      onTasks(tasks);
      toast.error(err instanceof ApiError ? err.message : "Couldn't delete the task.");
    }
  }

  const row = (t: TaskWithJob) => {
    const overdue = !t.done_at && t.due_on && today ? daysUntil(t.due_on, today) < 0 : false;
    const soon = !t.done_at && t.due_on && today ? daysUntil(t.due_on, today) <= 1 : false;
    return (
      <li key={t.id} className="group flex items-start gap-2.5 rounded-lg px-1 py-1.5 hover:bg-paper/70">
        <button
          type="button"
          role="checkbox"
          aria-checked={!!t.done_at}
          aria-label={t.done_at ? `Mark “${t.title}” as not done` : `Mark “${t.title}” as done`}
          onClick={() => toggle(t)}
          className={cn(
            "mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition-colors outline-none focus-visible:ring-4 focus-visible:ring-brand/25",
            t.done_at ? "border-fg bg-fg text-white" : "border-line-2 bg-white hover:border-fg-3",
          )}
        >
          {t.done_at && <Check className="size-3" strokeWidth={3} />}
        </button>
        <div className="min-w-0 flex-1">
          <p className={cn("text-sm leading-snug break-words", t.done_at && "text-fg-3 line-through")}>{t.title}</p>
          {(t.due_on || (showJob && t.job)) && (
            <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-fg-3">
              {t.due_on && !t.done_at && (
                <span className={cn(overdue && "font-medium text-[#b4233c]", !overdue && soon && "font-medium text-[#9a6700]")}>
                  {today ? `Due ${dueLabel(t.due_on, today)}` : " "}
                </span>
              )}
              {showJob && t.job && (
                <Link href={`/dashboard/applications/${t.job.id}`} className="truncate hover:text-fg hover:underline">
                  {t.job.company}
                </Link>
              )}
            </p>
          )}
        </div>
        <button
          type="button"
          aria-label={`Delete “${t.title}”`}
          onClick={() => remove(t)}
          className="grid size-6 shrink-0 place-items-center rounded-md text-fg-3 opacity-100 hover:bg-paper-2 hover:text-[#b4233c] sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
        >
          <Trash2 className="size-3.5" />
        </button>
      </li>
    );
  };

  return (
    <div>
      {open.length === 0 && done.length === 0 && <p className="mb-2 text-sm text-fg-3">{empty}</p>}
      {open.length > 0 && <ul className="-mx-1 flex flex-col">{open.map(row)}</ul>}

      <form onSubmit={add} className="mt-2 flex items-center gap-1.5">
        <label className="sr-only" htmlFor={`task-new-${applicationId ?? "all"}`}>
          New task
        </label>
        <div className="relative min-w-0 flex-1">
          <Plus className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-fg-3" aria-hidden />
          <input
            id={`task-new-${applicationId ?? "all"}`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="Add a task"
            className="h-8 w-full rounded-lg border border-transparent bg-paper/70 pr-2 pl-8 text-sm outline-none placeholder:text-fg-3 hover:bg-paper-2 focus-visible:border-brand focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-brand/15"
          />
        </div>
        {title.trim() && (
          <>
            <label className="sr-only" htmlFor={`task-due-${applicationId ?? "all"}`}>
              Due date
            </label>
            <input
              id={`task-due-${applicationId ?? "all"}`}
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="h-8 w-[132px] shrink-0 rounded-lg border border-line-2 bg-white px-2 text-xs outline-none focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15"
            />
            <button
              type="submit"
              disabled={adding}
              className="h-8 shrink-0 rounded-lg bg-fg px-3 text-xs font-medium text-white hover:bg-black disabled:opacity-50"
            >
              Add
            </button>
          </>
        )}
      </form>

      {done.length > 0 && (
        <details className="group/done mt-3">
          <summary className="cursor-pointer list-none text-xs font-medium text-fg-3 hover:text-fg-2">
            {done.length} done
          </summary>
          <ul className="-mx-1 mt-1 flex flex-col">{done.map(row)}</ul>
        </details>
      )}
    </div>
  );
}
