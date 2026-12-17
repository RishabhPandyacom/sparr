"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, Flag, ListChecks } from "lucide-react";
import type { Agenda } from "@/lib/api/types";
import { formatDay, formatInstant, relativeDays, todayYmd, useNow } from "@/lib/jobs/dates";
import { upcoming } from "@/lib/today/insights";
import { TaskList, type TaskWithJob } from "@/components/jobs/tasks";
import { cn } from "@/lib/utils";

/** Today's top card: the next two weeks of rounds and closing dates, and open tasks. */
export function UpNext({ agenda, className }: { agenda: Agenda; className?: string }) {
  const now = useNow();
  const [tasks, setTasks] = useState<TaskWithJob[]>(agenda.tasks);
  const today = now ? todayYmd(new Date(now)) : null;
  const items = now && today ? upcoming(agenda, new Date(now), today).slice(0, 6) : null;

  return (
    <section aria-labelledby="upnext-h" className={cn("min-w-0 rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgb(23_21_18/0.04)]", className)}>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <div className="min-w-0 p-6 md:border-r md:border-line">
          <div className="flex items-center justify-between gap-3">
            <h2 id="upnext-h" className="flex items-center gap-2 text-[15px] font-semibold">
              <CalendarClock className="size-4 text-fg-3" aria-hidden /> Coming up
            </h2>
            <Link href="/dashboard/applications?view=calendar" className="group flex items-center gap-1 text-[13px] font-medium text-fg-2 hover:text-fg">
              Calendar <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
          {items == null ? (
            <div className="mt-4 space-y-2" aria-hidden>
              {[0, 1].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-paper" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="mt-4 text-sm text-fg-3">
              No rounds or closing dates in the next two weeks. Add rounds from a job&apos;s page and they show here.
            </p>
          ) : (
            <ul className="mt-3 space-y-1">
              {items.map((it) => {
                const Icon = it.kind === "interview" ? CalendarClock : Flag;
                const when =
                  it.kind === "interview"
                    ? `${formatInstant(it.at)} · open prep`
                    : `${formatDay(it.day, { weekday: "short", day: "numeric", month: "short" })} · ${relativeDays(it.day, today!)}`;
                return (
                  <li key={`${it.kind}-${it.kind === "interview" ? it.at : it.day}-${it.job?.id}`}>
                    <Link href={it.href} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-paper">
                      <span
                        className={cn(
                          "grid size-8 shrink-0 place-items-center rounded-lg",
                          it.kind === "interview" ? "bg-brand-soft text-brand" : "bg-[#fde3e7] text-[#9f1d33]",
                        )}
                        aria-hidden
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {it.job?.company ?? "Interview"} <span className="font-normal text-fg-3">· {it.title}</span>
                        </span>
                        <span className="block truncate text-xs text-fg-3">{when}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="min-w-0 border-t border-line p-6 md:border-t-0">
          <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold">
            <ListChecks className="size-4 text-fg-3" aria-hidden /> Tasks
          </h2>
          <TaskList tasks={tasks} onTasks={setTasks} showJob empty="Nothing on your list. Add follow-ups and prep here or on a job." />
        </div>
      </div>
    </section>
  );
}
