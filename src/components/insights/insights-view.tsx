"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, CalendarRange, Copy, Filter, Hourglass, Minus, Waypoints } from "lucide-react";
import { toast } from "sonner";
import type { InsightsData } from "@/lib/api/types";
import { bySource, funnel, MIN_SAMPLE, stalled, weeklyActivity, weeklyReview } from "@/lib/insights/funnel";
import { addDays, dueFollowUps } from "@/lib/network/contacts";
import type { ContactLike, TouchLike as NetTouch } from "@/lib/network/contacts";
import { formatDay, todayYmd, useHydrated } from "@/lib/jobs/dates";
import { Hint, MiniButton, Panel } from "@/components/jobs/kit";
import { cn } from "@/lib/utils";

const pct = (v: number | null) => (v == null ? "–" : `${Math.round(v * 100)}%`);

export function InsightsView({
  data,
  contacts,
  touches,
}: {
  data: InsightsData;
  contacts: ContactLike[];
  touches: NetTouch[];
}) {
  const hydrated = useHydrated();
  const today = hydrated ? todayYmd() : null;
  const f = useMemo(() => funnel(data.applications, data.events), [data]);
  const sources = useMemo(() => bySource(data.applications, data.events), [data]);
  const weeks = useMemo(() => (today ? weeklyActivity(data.applications, data.events, data.touches, today) : []), [data, today]);
  const stuck = useMemo(() => (today ? stalled(data.applications, data.events, today) : []), [data, today]);
  const review = useMemo(() => {
    if (!today) return null;
    const horizon = addDays(today, 7);
    return weeklyReview({
      apps: data.applications,
      events: data.events,
      touches: data.touches,
      practice: data.practice,
      tasksDue: data.open_tasks.filter((t) => t.due_on && t.due_on <= horizon).length,
      followUpsDue: dueFollowUps(contacts, touches, today).length,
      today,
    });
  }, [data, contacts, touches, today]);

  if (data.applications.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line-2 bg-white/60 px-6 py-14 text-center">
        <Waypoints className="mx-auto size-6 text-fg-3" />
        <p className="mt-3 text-[15px] font-medium">Nothing to measure yet</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-fg-2">
          Add the jobs you are going for and move them along the board. Your funnel, reply rates and a weekly review build from there.
        </p>
        <Link href="/dashboard/applications" className="mt-5 inline-flex h-8 items-center rounded-full bg-fg px-3 text-[13px] font-medium text-white hover:bg-black">
          Go to applications
        </Link>
      </div>
    );
  }

  const top = Math.max(1, f.stages[0].count);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      {review && (
        <section aria-labelledby="review-h" className="min-w-0 rounded-2xl border border-line bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] text-fg-3">
                Weekly review · {formatDay(review.range.from)} – {formatDay(review.range.to)}
              </p>
              <h2 id="review-h" className="mt-1 text-balance text-[22px] font-semibold leading-snug tracking-[-0.02em]">{review.headline}</h2>
            </div>
            <MiniButton
              tone="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(review.text);
                  toast.success("Review copied");
                } catch {
                  toast.error("Couldn't copy");
                }
              }}
            >
              <Copy /> Copy
            </MiniButton>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            {review.stats.map((s) => {
              const d = s.value - s.previous;
              return (
                <div key={s.label} className="rounded-xl bg-paper px-4 py-3">
                  <dt className="truncate text-[12.5px] text-fg-3">{s.label}</dt>
                  <dd className="mt-1 flex items-baseline gap-2">
                    <span className="text-[22px] font-semibold tabular-nums">{s.value}</span>
                    <span className={cn("inline-flex items-center gap-0.5 text-[12px] tabular-nums", d > 0 ? "text-[#1f7a4d]" : d < 0 ? "text-[#b4233c]" : "text-fg-3")}>
                      {d > 0 ? <ArrowUpRight className="size-3" aria-hidden /> : d < 0 ? <ArrowDownRight className="size-3" aria-hidden /> : <Minus className="size-3" aria-hidden />}
                      {d === 0 ? "same" : Math.abs(d)}
                      <span className="sr-only"> compared with {s.previous} the week before</span>
                    </span>
                  </dd>
                </div>
              );
            })}
          </dl>
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            <ReviewList title="Went well" items={review.wins} empty="Nothing logged this week yet." dot="bg-[#1f7a4d]" />
            <ReviewList title="Keep an eye on" items={review.watch} empty="Nothing worrying." dot="bg-[#9a6700]" />
            <ReviewList title="Next week" items={review.next} dot="bg-fg" />
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel title="Your funnel" icon={Filter} id="funnel">
          <ol className="space-y-3">
            {f.stages.map((s, i) => (
              <li key={s.key}>
                <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                  <span className="font-medium">{s.label}</span>
                  <span className="tabular-nums text-fg-2">
                    {s.count}
                    {i > 0 && s.fromPrev !== null && f.enough && (
                      <span className="text-fg-3"> · {pct(s.fromPrev)} of {f.stages[i - 1].label.toLowerCase()}</span>
                    )}
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-paper-2" aria-hidden>
                  <div
                    className={cn("h-full rounded-full", ["bg-line-2", "bg-[#8f7cf8]", "bg-brand", "bg-[#1a7f4b]"][i])}
                    style={{ width: `${Math.max(s.count ? 2 : 0, (s.count / top) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ol>
          {!f.enough && (
            <p className="mt-4 text-[12.5px] text-fg-3">
              Rates appear once you have applied to {MIN_SAMPLE} jobs. Below that, one reply swings them too far to mean anything.
            </p>
          )}
        </Panel>
        <Panel title="Rates" icon={Hourglass} id="rates">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
            <Metric label="Heard back" value={f.enough ? pct(f.responseRate) : "–"} hint="Interview, offer or rejection" />
            <Metric label="Reached interview" value={f.enough ? pct(f.interviewRate) : "–"} />
            <Metric label="Reached offer" value={f.enough ? pct(f.offerRate) : "–"} />
            <Metric
              label="Applied to first interview"
              value={f.medianDaysToInterview == null ? "–" : `${f.medianDaysToInterview} d`}
              hint="Median, where both dates are known"
            />
          </dl>
          <p className="mt-4 text-[12px] text-fg-3">From your own board only, never compared with other people.</p>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Last eight weeks" icon={CalendarRange} id="weeks">
          {weeks.length > 0 && <WeekChart weeks={weeks} />}
        </Panel>
        <Panel title="Where interviews come from" id="sources">
          {sources.length === 0 ? (
            <Hint>Applied jobs will show here by source.</Hint>
          ) : (
            <table className="w-full text-[13.5px]">
              <thead>
                <tr className="text-left text-[12px] text-fg-3">
                  <th scope="col" className="pb-2 font-medium">Source</th>
                  <th scope="col" className="pb-2 text-right font-medium">Applied</th>
                  <th scope="col" className="pb-2 text-right font-medium">Interviews</th>
                  <th scope="col" className="pb-2 text-right font-medium">Rate</th>
                </tr>
              </thead>
              <tbody>
                {sources.map((s) => (
                  <tr key={s.source} className="border-t border-line/70">
                    <th scope="row" className="py-2 text-left font-normal">{s.source}</th>
                    <td className="py-2 text-right tabular-nums">{s.applied}</td>
                    <td className="py-2 text-right tabular-nums">{s.interviews}</td>
                    <td className="py-2 text-right tabular-nums text-fg-2">{s.enough ? pct(s.rate) : <span className="text-[12px] text-fg-3">too few</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>

      {stuck.length > 0 && (
        <Panel title="Waiting three weeks or more" id="stalled">
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {stuck.slice(0, 8).map((s) => (
              <li key={s.app.id}>
                <Link href={`/dashboard/applications/${s.app.id}`} className="flex min-w-0 items-center gap-3 rounded-xl border border-line px-3 py-2.5 hover:bg-paper">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium">{s.app.role}</span>
                    <span className="block truncate text-[12.5px] text-fg-3">{s.app.company}</span>
                  </span>
                  <span className="shrink-0 text-[12.5px] tabular-nums text-fg-3">{s.days} days</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12.5px] text-fg-3">A short check-in often gets an answer. If not, move it to Rejected and free up the headspace.</p>
        </Panel>
      )}
    </div>
  );
}

function ReviewList({ title, items, empty, dot }: { title: string; items: string[]; empty?: string; dot: string }) {
  return (
    <div className="min-w-0">
      <h3 className="text-[13px] font-semibold">{title}</h3>
      {items.length ? (
        <ul className="mt-2 space-y-1.5">
          {items.map((t, i) => (
            <li key={i} className="flex gap-2 text-[13.5px] text-fg-2">
              <span aria-hidden className={cn("mt-[7px] size-1.5 shrink-0 rounded-full", dot)} />
              {t}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[13px] text-fg-3">{empty}</p>
      )}
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12.5px] text-fg-3">{label}</dt>
      <dd className="mt-0.5 text-[22px] font-semibold tabular-nums">{value}</dd>
      {hint && <dd className="text-[11.5px] text-fg-3">{hint}</dd>}
    </div>
  );
}

const SERIES = [
  { key: "applied", label: "Applications", cls: "bg-brand" },
  { key: "interviews", label: "Interviews", cls: "bg-[#1a7f4b]" },
  { key: "touches", label: "Conversations", cls: "bg-[#e0a526]" },
] as const;

function WeekChart({ weeks }: { weeks: ReturnType<typeof weeklyActivity> }) {
  const max = Math.max(1, ...weeks.flatMap((w) => SERIES.map((s) => w[s.key])));
  return (
    <figure className="relative">
      <div className="flex h-36 items-end gap-2" aria-hidden>
        {weeks.map((w) => (
          <div key={w.start} className="flex h-full min-w-0 flex-1 flex-col justify-end">
            <div className="flex h-full items-end justify-center gap-[3px]">
              {SERIES.map((s) => (
                <div
                  key={s.key}
                  className={cn("w-full max-w-[10px] rounded-t-[3px]", s.cls, w[s.key] === 0 && "opacity-0")}
                  style={{ height: `${(w[s.key] / max) * 100}%`, minHeight: w[s.key] ? 3 : 0 }}
                  title={`${s.label}: ${w[s.key]}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-2 border-t border-line pt-1.5" aria-hidden>
        {weeks.map((w) => (
          <span key={w.start} className="min-w-0 flex-1 truncate text-center text-[11px] tabular-nums text-fg-3">{w.label}</span>
        ))}
      </div>
      <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-fg-2">
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span aria-hidden className={cn("size-2 rounded-sm", s.cls)} />
            {s.label}
          </span>
        ))}
        <span className="text-fg-3">· week starting</span>
      </figcaption>
      <div className="sr-only">
      <table>
        <caption>Activity per week, last eight weeks</caption>
        <thead>
          <tr>
            <th scope="col">Week starting</th>
            {SERIES.map((s) => (
              <th key={s.key} scope="col">{s.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.start}>
              <th scope="row">{formatDay(w.start)}</th>
              {SERIES.map((s) => (
                <td key={s.key}>{w[s.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </figure>
  );
}
