"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { AppStatus, Application } from "@/lib/api/types";
import { formatSalary, statusDot, STATUSES, workModeLabel } from "@/lib/jobs/model";
import { daysUntil, dueLabel, formatDay, todayYmd, useHydrated } from "@/lib/jobs/dates";
import type { JobQuery, SortKey } from "@/lib/jobs/query";
import { SORTS } from "@/lib/jobs/query";
import { cn } from "@/lib/utils";
import { PRIORITY_SHORT, PRIORITY_TONE } from "./board-view";

const COLS: { label: string; sort?: SortKey; className?: string }[] = [
  { label: "Job", sort: "company", className: "min-w-[220px]" },
  { label: "Stage", className: "w-[150px]" },
  { label: "Priority", sort: "priority", className: "w-[92px]" },
  { label: "Location", className: "min-w-[150px]" },
  { label: "Salary", sort: "salary", className: "w-[120px]" },
  { label: "Closes", sort: "deadline", className: "w-[120px]" },
  { label: "Applied", sort: "applied", className: "w-[110px]" },
  { label: "Tags", className: "min-w-[140px]" },
];

/** Every job as a row. Headers sort; the stage cell edits in place. */
export function TableView({
  apps,
  query,
  onSort,
  onMove,
}: {
  apps: Application[];
  query: JobQuery;
  onSort: (sort: SortKey, dir: "asc" | "desc") => void;
  onMove: (app: Application, status: AppStatus) => void;
}) {
  const hydrated = useHydrated();
  const today = hydrated ? todayYmd() : null;

  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgb(23_21_18/0.04)]">
      <table className="w-full min-w-[1040px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-line bg-paper/60 text-left">
            {COLS.map((c) => {
              const active = c.sort && query.sort === c.sort;
              const natural = SORTS.find((s) => s.key === c.sort)?.dir ?? "asc";
              const next = active ? (query.dir === "asc" ? "desc" : "asc") : natural;
              return (
                <th
                  key={c.label}
                  scope="col"
                  aria-sort={active ? (query.dir === "asc" ? "ascending" : "descending") : undefined}
                  className={cn("px-3 py-2.5 text-xs font-medium whitespace-nowrap text-fg-3", c.className)}
                >
                  {c.sort ? (
                    <button
                      type="button"
                      onClick={() => onSort(c.sort!, next)}
                      className={cn("inline-flex items-center gap-1 rounded hover:text-fg", active && "text-fg")}
                    >
                      {c.label}
                      {active && (query.dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {apps.map((a) => {
            const salary = formatSalary(a);
            const live = a.status === "wishlist" || a.status === "applied";
            const n = a.deadline && today ? daysUntil(a.deadline, today) : null;
            return (
              <tr key={a.id} className="group border-b border-line last:border-0 hover:bg-paper/50">
                <td className="px-3 py-2.5">
                  <Link href={`/dashboard/applications/${a.id}`} className="block min-w-0 rounded outline-none focus-visible:ring-4 focus-visible:ring-brand/25">
                    <span className="block truncate font-medium group-hover:underline">{a.role}</span>
                    <span className="block truncate text-[13px] text-fg-3">{a.company}</span>
                  </Link>
                </td>
                <td className="px-3 py-2.5">
                  <label className="relative block">
                    <span className="sr-only">Stage for {a.company}</span>
                    <span className={cn("pointer-events-none absolute top-1/2 left-2.5 size-2 -translate-y-1/2 rounded-full", statusDot(a.status))} />
                    <select
                      value={a.status}
                      onChange={(e) => onMove(a, e.target.value as AppStatus)}
                      className="h-8 w-full cursor-pointer appearance-none rounded-lg border border-transparent bg-transparent pr-2 pl-6 text-[13px] outline-none hover:border-line hover:bg-white focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15"
                    >
                      {STATUSES.map((s) => (
                        <option key={s.status} value={s.status}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </td>
                <td className="px-3 py-2.5">
                  {a.priority > 0 ? (
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", PRIORITY_TONE[a.priority])}>
                      {PRIORITY_SHORT[a.priority]}
                    </span>
                  ) : (
                    <span className="text-fg-3">–</span>
                  )}
                </td>
                <td className="max-w-[200px] truncate px-3 py-2.5 text-fg-2">
                  {[a.location, workModeLabel(a.work_mode)].filter(Boolean).join(" · ") || <span className="text-fg-3">–</span>}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap text-fg-2 tabular-nums">{salary ?? <span className="text-fg-3">–</span>}</td>
                <td
                  className={cn(
                    "px-3 py-2.5 whitespace-nowrap tabular-nums",
                    live && n != null && n >= 0 && n <= 3 ? "font-medium text-[#b4233c]" : "text-fg-2",
                    !live && "text-fg-3",
                  )}
                >
                  {a.deadline ? (live && today ? dueLabel(a.deadline, today) : formatDay(a.deadline)) : <span className="text-fg-3">–</span>}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap text-fg-2 tabular-nums">
                  {a.applied_on ? formatDay(a.applied_on) : <span className="text-fg-3">–</span>}
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex flex-wrap gap-1">
                    {(a.tags ?? []).slice(0, 3).map((t) => (
                      <span key={t} className="rounded-full bg-paper-2 px-2 py-0.5 text-[11px] text-fg-2">
                        {t}
                      </span>
                    ))}
                    {(a.tags?.length ?? 0) > 3 && <span className="text-[11px] text-fg-3">+{a.tags.length - 3}</span>}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
