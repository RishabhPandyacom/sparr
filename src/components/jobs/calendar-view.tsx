"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, CheckSquare, ChevronLeft, ChevronRight, Flag } from "lucide-react";
import { api } from "@/lib/api/client";
import type { Agenda, Application } from "@/lib/api/types";
import { formatDay, formatTime, localYmd, monthGrid, todayYmd, useHydrated } from "@/lib/jobs/dates";
import { cn } from "@/lib/utils";

type Item = {
  key: string;
  day: string;
  kind: "interview" | "deadline" | "task";
  label: string;
  sub?: string;
  time?: string;
  href: string;
};

const TONE: Record<Item["kind"], string> = {
  interview: "bg-brand-soft text-brand-2",
  deadline: "bg-[#fde3e7] text-[#9f1d33]",
  task: "bg-paper-2 text-fg-2",
};
const SWATCH: Record<Item["kind"], string> = { interview: "bg-brand", deadline: "bg-[#d92d4b]", task: "bg-fg-3" };
const ICON = { interview: CalendarClock, deadline: Flag, task: CheckSquare };
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Rounds, closing dates and due tasks on a month grid (a list on phones). */
export function CalendarView({ apps, filtered }: { apps: Application[]; filtered: boolean }) {
  const hydrated = useHydrated();
  const [agenda, setAgenda] = useState<Agenda | null>(null);
  const [failed, setFailed] = useState(false);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    let live = true;
    api<Agenda>("/api/agenda")
      .then((a) => live && setAgenda(a))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const items = useMemo(() => {
    if (!agenda || !hydrated) return [];
    const visible = new Set(apps.map((a) => a.id));
    const keep = (id: string | undefined) => (id ? visible.has(id) : !filtered);
    const out: Item[] = [];
    for (const e of agenda.interviews) {
      if (!keep(e.job?.id)) continue;
      out.push({
        key: `i-${e.id}`,
        day: localYmd(e.occurs_at),
        kind: "interview",
        label: e.title,
        sub: e.job?.company,
        time: formatTime(e.occurs_at),
        href: `/dashboard/applications/${e.application_id}#rounds`,
      });
    }
    for (const d of agenda.deadlines) {
      if (!keep(d.job.id)) continue;
      out.push({ key: `d-${d.job.id}`, day: d.date, kind: "deadline", label: `${d.job.company} closes`, sub: d.job.role, href: `/dashboard/applications/${d.job.id}` });
    }
    for (const t of agenda.tasks) {
      if (!t.due_on || !keep(t.job?.id)) continue;
      out.push({
        key: `t-${t.id}`,
        day: t.due_on,
        kind: "task",
        label: t.title,
        sub: t.job?.company,
        href: t.job ? `/dashboard/applications/${t.job.id}` : "/dashboard",
      });
    }
    return out.sort((a, b) => a.day.localeCompare(b.day) || (a.time ?? "").localeCompare(b.time ?? ""));
  }, [agenda, apps, filtered, hydrated]);

  if (!hydrated) return <div className="h-[560px] animate-pulse rounded-2xl border border-line bg-white" aria-hidden />;

  const today = todayYmd();
  const [ty, tm] = today.split("-").map(Number);
  const cursor = new Date(Date.UTC(ty, tm - 1 + offset, 1));
  const year = cursor.getUTCFullYear();
  const month = cursor.getUTCMonth();
  const days = monthGrid(year, month);
  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
  const byDay = new Map<string, Item[]>();
  for (const it of items) byDay.set(it.day, [...(byDay.get(it.day) ?? []), it]);
  const inMonth = items.filter((i) => i.day.startsWith(monthKey));

  return (
    <div className="rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgb(23_21_18/0.04)]">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
        <h2 className="text-[15px] font-semibold" aria-live="polite">
          {cursor.toLocaleDateString("en-AU", { month: "long", year: "numeric", timeZone: "UTC" })}
        </h2>
        <div className="ml-auto flex items-center gap-1">
          <button type="button" aria-label="Previous month" onClick={() => setOffset((o) => o - 1)} className="grid size-8 place-items-center rounded-full text-fg-2 hover:bg-paper-2">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" onClick={() => setOffset(0)} disabled={offset === 0} className="h-8 rounded-full px-3 text-[13px] font-medium text-fg-2 hover:bg-paper-2 disabled:opacity-40">
            Today
          </button>
          <button type="button" aria-label="Next month" onClick={() => setOffset((o) => o + 1)} className="grid size-8 place-items-center rounded-full text-fg-2 hover:bg-paper-2">
            <ChevronRight className="size-4" />
          </button>
        </div>
        <div className="flex w-full flex-wrap gap-3 text-xs text-fg-3 sm:w-auto sm:order-first sm:mr-4">
          {(["interview", "deadline", "task"] as const).map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", SWATCH[k])} aria-hidden />
              {k === "interview" ? "Rounds" : k === "deadline" ? "Closing dates" : "Tasks"}
            </span>
          ))}
        </div>
      </div>

      {failed && <p className="px-4 py-3 text-sm text-[#b4233c]">Couldn&apos;t load rounds and tasks. Closing dates may be missing too.</p>}

      {/* Month grid, tablet and up */}
      <div className="hidden sm:block">
        <div className="grid grid-cols-7 border-b border-line text-xs font-medium text-fg-3">
          {WEEKDAYS.map((d) => (
            <div key={d} className="px-2 py-2">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d, i) => {
            const list = byDay.get(d) ?? [];
            const out = !d.startsWith(monthKey);
            return (
              <div
                key={d}
                className={cn(
                  "min-h-[104px] min-w-0 border-line p-1.5",
                  i % 7 !== 6 && "border-r",
                  i < 35 && "border-b",
                  out && "bg-paper/50",
                )}
              >
                <div
                  className={cn(
                    "mb-1 grid size-6 place-items-center rounded-full text-xs tabular-nums",
                    d === today ? "bg-fg font-semibold text-white" : out ? "text-fg-3" : "text-fg",
                  )}
                >
                  {Number(d.slice(8))}
                </div>
                <ul className="flex flex-col gap-0.5">
                  {list.slice(0, 3).map((it) => (
                    <li key={it.key}>
                      <Link
                        href={it.href}
                        title={[it.time, it.label, it.sub].filter(Boolean).join(" · ")}
                        className={cn("block truncate rounded-md px-1.5 py-0.5 text-[11px] leading-tight font-medium hover:brightness-95", TONE[it.kind])}
                      >
                        {it.time && <span className="mr-1 font-normal">{it.time}</span>}
                        {it.kind === "interview" && it.sub ? it.sub : it.label}
                      </Link>
                    </li>
                  ))}
                  {list.length > 3 && <li className="px-1.5 text-[11px] text-fg-3">+{list.length - 3} more</li>}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      {/* Agenda list, phones */}
      <div className="sm:hidden">
        {inMonth.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-fg-3">Nothing scheduled this month.</p>
        ) : (
          <ul className="divide-y divide-line">
            {inMonth.map((it) => {
              const Icon = ICON[it.kind];
              return (
                <li key={it.key}>
                  <Link href={it.href} className="flex items-center gap-3 px-4 py-3 hover:bg-paper/60">
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", TONE[it.kind])} aria-hidden>
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{it.label}</span>
                      <span className="block truncate text-xs text-fg-3">
                        {formatDay(it.day, { weekday: "short", day: "numeric", month: "short" })}
                        {it.time ? ` · ${it.time}` : ""}
                        {it.sub ? ` · ${it.sub}` : ""}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
