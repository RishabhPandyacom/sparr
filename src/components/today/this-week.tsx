"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, ChartNoAxesColumn, UsersRound } from "lucide-react";
import type { InsightsData, Network } from "@/lib/api/types";
import { addDays, awaitingReply, dueFollowUps, groupTouches, relationshipLabel } from "@/lib/network/contacts";
import { weeklyReview } from "@/lib/insights/funnel";
import { todayYmd, useHydrated } from "@/lib/jobs/dates";
import { Avatar, followUpText } from "@/components/network/network-board";
import { cn } from "@/lib/utils";

const card = "min-w-0 rounded-2xl border border-line bg-white p-6 shadow-[0_1px_2px_rgb(23_21_18/0.04)]";

function Title({ id, icon: Icon, title, href, link }: { id: string; icon: typeof UsersRound; title: string; href: string; link: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="flex items-center gap-2 text-[15px] font-semibold">
        <Icon className="size-4 text-fg-3" aria-hidden /> {title}
      </h2>
      <Link href={href} className="group flex items-center gap-1 text-[13px] font-medium text-fg-2 hover:text-fg">
        {link}
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </div>
  );
}

/** Contacts due a follow-up, most overdue first. */
export function KeepInTouch({ network, className }: { network: Network; className?: string }) {
  const hydrated = useHydrated();
  const today = hydrated ? todayYmd() : null;
  const due = useMemo(() => (today ? dueFollowUps(network.contacts, network.touches, today, 1) : null), [network, today]);
  const by = useMemo(() => groupTouches(network.touches), [network]);

  return (
    <section aria-labelledby="keep-h" className={cn(card, className)}>
      <Title id="keep-h" icon={UsersRound} title="Keep in touch" href="/dashboard/network" link="Network" />
      {network.contacts.length === 0 ? (
        <div className="mt-4 flex flex-col items-start gap-3 rounded-xl border border-dashed border-line-2 bg-paper/60 p-5 sm:flex-row sm:items-center">
          <p className="flex-1 text-sm text-fg-2">Add the people in your search and Sparr reminds you when to get back to each of them.</p>
          <Link href="/dashboard/network?new=1" className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-fg px-4 text-sm font-medium text-white hover:bg-black">
            Add a contact <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      ) : due == null ? (
        <div className="mt-4 h-24 animate-pulse rounded-xl bg-paper" aria-hidden />
      ) : due.length === 0 ? (
        <p className="mt-4 text-sm text-fg-3">Nobody is due a follow-up. Your network is up to date.</p>
      ) : (
        <ul className="mt-3 grid grid-cols-1 gap-1 sm:grid-cols-2">
          {due.slice(0, 4).map(({ contact: c, followUp: f }) => (
            <li key={c.id} className="min-w-0">
              <Link href={`/dashboard/network?id=${c.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-paper">
                <Avatar name={c.name} className="size-8 text-[11.5px]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{c.name}</span>
                  <span className={cn("block truncate text-xs", f.inDays < 0 ? "text-[#b4233c]" : "text-fg-3")}>
                    {awaitingReply(by.get(c.id) ?? [], today!) ? "Awaiting reply · " : `${relationshipLabel(c.relationship)} · `}
                    {followUpText(f, today!)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {due && due.length > 4 && <p className="mt-2 text-xs text-fg-3">and {due.length - 4} more</p>}
    </section>
  );
}

/** The weekly review, condensed: headline and the first thing to do next. */
export function ThisWeek({ data, network, className }: { data: InsightsData; network: Network; className?: string }) {
  const hydrated = useHydrated();
  const today = hydrated ? todayYmd() : null;
  const review = useMemo(() => {
    if (!today) return null;
    const horizon = addDays(today, 7);
    return weeklyReview({
      apps: data.applications,
      events: data.events,
      touches: data.touches,
      practice: data.practice,
      tasksDue: data.open_tasks.filter((t) => t.due_on && t.due_on <= horizon).length,
      followUpsDue: dueFollowUps(network.contacts, network.touches, today).length,
      today,
    });
  }, [data, network, today]);

  return (
    <section aria-labelledby="week-h" className={cn(card, "flex flex-col", className)}>
      <Title id="week-h" icon={ChartNoAxesColumn} title="This week" href="/dashboard/insights" link="Review" />
      {review == null ? (
        <div className="mt-4 h-24 animate-pulse rounded-xl bg-paper" aria-hidden />
      ) : (
        <>
          <p className="mt-4 text-balance text-[17px] font-semibold leading-snug tracking-[-0.015em]">{review.headline}</p>
          <dl className="mt-4 grid grid-cols-3 gap-2">
            {review.stats.slice(0, 3).map((s) => (
              <div key={s.label} className="min-w-0">
                <dt className="truncate text-[11.5px] text-fg-3">{s.label}</dt>
                <dd className="text-lg font-semibold tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
          {review.next[0] && (
            <p className="mt-auto border-t border-line pt-3 text-[13px] text-fg-2">
              <span className="font-medium text-fg">Next: </span>
              {review.next[0]}
            </p>
          )}
        </>
      )}
    </section>
  );
}
