"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, Plus } from "lucide-react";
import type { AppStatus, Application } from "@/lib/api/types";
import { formatSalary, STATUSES, workModeLabel } from "@/lib/jobs/model";
import { daysUntil, dueLabel, todayYmd, useHydrated } from "@/lib/jobs/dates";
import { cn } from "@/lib/utils";

export const PRIORITY_TONE = ["", "bg-sky text-[#1d4d8f]", "bg-butter text-[#7a5a00]", "bg-[#fde3e7] text-[#9f1d33]"];
export const PRIORITY_SHORT = ["", "Low", "Med", "High"];

/** Kanban by stage. Cards drag between columns; each also has a stage menu for keyboard users. */
export function BoardView({
  apps,
  onMove,
  onAdd,
}: {
  apps: Application[];
  onMove: (app: Application, status: AppStatus) => void;
  onAdd: (status: AppStatus) => void;
}) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<AppStatus | null>(null);
  const hydrated = useHydrated();
  const today = hydrated ? todayYmd() : null;

  function drop(status: AppStatus) {
    const app = apps.find((a) => a.id === dragId);
    setDragId(null);
    setOverCol(null);
    if (app && app.status !== status) onMove(app, status);
  }

  return (
    <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-5 lg:overflow-visible">
      {STATUSES.map((col) => {
        const items = apps.filter((a) => a.status === col.status);
        return (
          <section
            key={col.status}
            aria-label={col.label}
            onDragOver={(e) => {
              if (!dragId) return;
              e.preventDefault();
              if (overCol !== col.status) setOverCol(col.status);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverCol(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              drop(col.status);
            }}
            className={cn(
              "group/col flex min-h-48 w-[264px] shrink-0 snap-start flex-col rounded-2xl bg-paper-2/70 p-2 transition-colors lg:w-auto",
              overCol === col.status && "bg-brand-soft ring-2 ring-brand/30",
            )}
          >
            <h2 className="mb-2 flex items-center gap-2 px-1.5 pt-1 text-[13px] font-medium text-fg-2">
              <span className={cn("size-2 rounded-full", col.dot)} aria-hidden />
              {col.label}
              <span className="ml-auto text-xs text-fg-3 tabular-nums">{items.length}</span>
            </h2>
            <ul className="grid gap-2">
              {items.map((a) => {
                const salary = formatSalary(a);
                const n = a.deadline && today ? daysUntil(a.deadline, today) : null;
                const live = a.status === "wishlist" || a.status === "applied";
                return (
                  <li
                    key={a.id}
                    draggable
                    onDragStart={(e) => {
                      setDragId(a.id);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", a.id);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverCol(null);
                    }}
                    className={cn(
                      "relative cursor-grab rounded-xl border border-line bg-white p-3 shadow-[0_1px_2px_rgb(23_21_18/0.05)] transition-[box-shadow,opacity] hover:shadow-soft active:cursor-grabbing",
                      dragId === a.id && "opacity-50",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/dashboard/applications/${a.id}`}
                          draggable={false}
                          className="block truncate text-sm leading-tight font-semibold outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-4 focus-visible:after:ring-brand/25"
                        >
                          {a.company}
                        </Link>
                        <div className="mt-0.5 text-[13px] text-fg-2">{a.role}</div>
                      </div>
                      {a.priority > 0 && (
                        <span className={cn("shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold", PRIORITY_TONE[a.priority])}>
                          {PRIORITY_SHORT[a.priority]}
                        </span>
                      )}
                    </div>
                    {(a.location || a.work_mode || salary) && (
                      <div className="mt-1 truncate text-xs text-fg-3">
                        {[a.location, workModeLabel(a.work_mode), salary].filter(Boolean).join(" · ")}
                      </div>
                    )}
                    {a.tags?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {a.tags.slice(0, 3).map((t) => (
                          <span key={t} className="rounded-full bg-paper-2 px-2 py-0.5 text-[11px] text-fg-2">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-2.5 flex items-center gap-2">
                      <select
                        aria-label={`Move ${a.company}`}
                        value={a.status}
                        onChange={(e) => onMove(a, e.target.value as AppStatus)}
                        className="relative z-10 h-7 min-w-0 flex-1 rounded-lg border border-line bg-paper px-2 text-xs text-fg-2"
                      >
                        {STATUSES.map((c) => (
                          <option key={c.status} value={c.status}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      {a.deadline && live && (
                        <span
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1 text-[11px] text-fg-3",
                            n != null && n >= 0 && n <= 3 && "font-medium text-[#b4233c]",
                          )}
                          title="Applications close"
                        >
                          <CalendarDays className="size-3" aria-hidden />
                          {today ? dueLabel(a.deadline, today) : " "}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={() => onAdd(col.status)}
              className="mt-2 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] text-fg-3 opacity-100 transition-opacity hover:bg-white/70 hover:text-fg-2 lg:opacity-0 lg:group-hover/col:opacity-100 lg:focus-visible:opacity-100"
            >
              <Plus className="size-3.5" aria-hidden /> Add to {col.label.toLowerCase()}
            </button>
          </section>
        );
      })}
    </div>
  );
}
