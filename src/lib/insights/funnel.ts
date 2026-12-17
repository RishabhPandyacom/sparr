/**
 * Search analytics from the user's own records: the funnel, where replies come
 * from, how long things take, and a weekly review written from those counts.
 *
 * Every sentence the review writes is a count or a comparison of counts the
 * user can check on the board. Below a sample size the engine says
 * "too early to tell" rather than report a rate.
 */
import type { AppStatus } from "@/lib/api/types";
import { addDays } from "@/lib/network/contacts";
import { daysUntil } from "@/lib/jobs/dates";

export type AppLike = {
  id: string;
  company: string;
  role: string;
  status: AppStatus;
  source: string | null;
  applied_on: string | null;
  created_at: string;
  updated_at?: string;
};

export type EventLike = {
  application_id: string;
  kind: string;
  occurs_at: string;
  meta?: Record<string, unknown> | null;
};

export type TouchLike = { occurs_on: string; kind: string };

/** Below this many applications a rate is noise, and the screens say so. */
export const MIN_SAMPLE = 5;

const RANK: Record<AppStatus, number> = { wishlist: 0, applied: 1, interviewing: 2, offer: 3, rejected: -1 };

const day = (iso: string) => iso.slice(0, 10);

function eventsByApp(events: EventLike[]) {
  const by = new Map<string, EventLike[]>();
  for (const e of events) by.set(e.application_id, [...(by.get(e.application_id) ?? []), e]);
  for (const list of by.values()) list.sort((a, b) => (a.occurs_at < b.occurs_at ? -1 : 1));
  return by;
}

export type Journey = {
  app: AppLike;
  appliedOn: string | null;
  interviewOn: string | null;
  offerOn: string | null;
  rejectedOn: string | null;
  /** Highest stage reached, counting stages passed through before a rejection. */
  reached: 0 | 1 | 2 | 3;
  /** Date of the latest status change, if any was logged. */
  lastMove: string | null;
};

/** What happened to one application, reconstructed from its status history. */
export function journey(app: AppLike, events: EventLike[]): Journey {
  let appliedOn = app.applied_on;
  let interviewOn = null as string | null;
  let offerOn = null as string | null;
  let rejectedOn = null as string | null;
  let reached = Math.max(0, RANK[app.status]) as Journey["reached"];
  let lastMove = null as string | null;
  for (const e of events) {
    const when = day(e.occurs_at);
    if (e.kind === "status") {
      const to = e.meta?.to as AppStatus | undefined;
      const from = e.meta?.from as AppStatus | undefined;
      if (!to) continue;
      lastMove = lastMove && lastMove > when ? lastMove : when;
      if (to === "applied") appliedOn ??= when;
      if (to === "interviewing") interviewOn ??= when;
      if (to === "offer") offerOn ??= when;
      if (to === "rejected") rejectedOn ??= when;
      reached = Math.max(reached, RANK[to] ?? 0, from ? Math.max(0, RANK[from]) : 0) as Journey["reached"];
    } else if (e.kind === "interview") {
      interviewOn = interviewOn && interviewOn < when ? interviewOn : when;
      reached = Math.max(reached, 2) as Journey["reached"];
    }
  }
  if (appliedOn && reached === 0) reached = 1;
  if (app.status === "rejected") rejectedOn ??= day(app.updated_at ?? app.created_at);
  return { app, appliedOn, interviewOn, offerOn, rejectedOn, reached, lastMove };
}

export function journeys(apps: AppLike[], events: EventLike[]) {
  const by = eventsByApp(events);
  return apps.map((a) => journey(a, by.get(a.id) ?? []));
}

export type Stage = { key: "saved" | "applied" | "interview" | "offer"; label: string; count: number; fromPrev: number | null };

export type Funnel = {
  stages: Stage[];
  rejected: number;
  /** Applications that heard back at all (interview, offer or rejection). */
  responses: number;
  responseRate: number | null;
  interviewRate: number | null;
  offerRate: number | null;
  /** Median days from applying to a first interview, over those that got one. */
  medianDaysToInterview: number | null;
  enough: boolean;
};

export function funnel(apps: AppLike[], events: EventLike[]): Funnel {
  const js = journeys(apps, events);
  const applied = js.filter((j) => j.reached >= 1);
  const interview = js.filter((j) => j.reached >= 2);
  const offer = js.filter((j) => j.reached >= 3);
  const counts = [js.length, applied.length, interview.length, offer.length];
  const labels: [Stage["key"], string][] = [
    ["saved", "Saved"],
    ["applied", "Applied"],
    ["interview", "Interviewing"],
    ["offer", "Offer"],
  ];
  const stages = labels.map(([key, label], i) => ({
    key,
    label,
    count: counts[i],
    fromPrev: i === 0 || counts[i - 1] === 0 ? null : counts[i] / counts[i - 1],
  }));
  const responses = applied.filter((j) => j.reached >= 2 || j.app.status === "rejected").length;
  const rate = (k: number) => (applied.length ? k / applied.length : null);
  const waits = interview
    .filter((j) => j.appliedOn && j.interviewOn)
    .map((j) => daysUntil(j.interviewOn!, j.appliedOn!))
    .filter((d) => d >= 0);
  return {
    stages,
    rejected: js.filter((j) => j.app.status === "rejected").length,
    responses,
    responseRate: rate(responses),
    interviewRate: rate(interview.length),
    offerRate: rate(offer.length),
    medianDaysToInterview: median(waits),
    enough: applied.length >= MIN_SAMPLE,
  };
}

export type SourceRow = { source: string; applied: number; interviews: number; rate: number | null; enough: boolean };

/** Which channels lead to interviews. Rates under the sample size are withheld. */
export function bySource(apps: AppLike[], events: EventLike[]): SourceRow[] {
  const rows = new Map<string, SourceRow>();
  for (const j of journeys(apps, events)) {
    if (j.reached < 1) continue;
    const source = j.app.source?.trim() || "Not recorded";
    const r = rows.get(source) ?? { source, applied: 0, interviews: 0, rate: null, enough: false };
    r.applied += 1;
    if (j.reached >= 2) r.interviews += 1;
    rows.set(source, r);
  }
  return [...rows.values()]
    .map((r) => ({ ...r, enough: r.applied >= MIN_SAMPLE, rate: r.applied >= MIN_SAMPLE ? r.interviews / r.applied : null }))
    .sort((a, b) => b.applied - a.applied || a.source.localeCompare(b.source));
}

/** Applied, no movement for `days` days, still waiting. */
export function stalled(apps: AppLike[], events: EventLike[], today: string, days = 21) {
  return journeys(apps, events)
    .filter((j) => j.app.status === "applied")
    .map((j) => ({ j, since: latest(j.appliedOn, j.lastMove) ?? day(j.app.created_at) }))
    .filter(({ since }) => -daysUntil(since, today) >= days)
    .map(({ j, since }) => ({ app: j.app, since, days: -daysUntil(since, today) }))
    .sort((a, b) => b.days - a.days);
}

export type Week = { start: string; label: string; saved: number; applied: number; interviews: number; touches: number };

export function mondayOf(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // Monday = 0
  return addDays(ymd, -dow);
}

/** Activity per calendar week (Monday start), oldest first. */
export function weeklyActivity(
  apps: AppLike[],
  events: EventLike[],
  touches: TouchLike[],
  today: string,
  weeks = 8,
): Week[] {
  const first = addDays(mondayOf(today), -7 * (weeks - 1));
  const out: Week[] = Array.from({ length: weeks }, (_, i) => {
    const start = addDays(first, 7 * i);
    const [, m, d] = start.split("-").map(Number);
    return { start, label: `${d}/${m}`, saved: 0, applied: 0, interviews: 0, touches: 0 };
  });
  const slot = (ymd: string | null) => {
    if (!ymd || ymd < first || ymd > today) return null;
    return out[Math.floor(-daysUntil(first, ymd) / 7)] ?? null;
  };
  for (const j of journeys(apps, events)) {
    const s = slot(day(j.app.created_at));
    if (s) s.saved += 1;
    const a = slot(j.appliedOn);
    if (a) a.applied += 1;
  }
  for (const e of events) {
    if (e.kind !== "interview") continue;
    const s = slot(day(e.occurs_at));
    if (s) s.interviews += 1;
  }
  for (const t of touches) {
    if (t.kind === "note") continue;
    const s = slot(t.occurs_on);
    if (s) s.touches += 1;
  }
  return out;
}

// ── Weekly review ───────────────────────────────────────────────────────────

export type ReviewInput = {
  apps: AppLike[];
  events: EventLike[];
  touches?: TouchLike[];
  /** Practice answers logged, as dates. */
  practice?: string[];
  /** Open tasks due in the coming week. */
  tasksDue?: number;
  /** Contacts due a follow-up. */
  followUpsDue?: number;
  today: string;
};

export type ReviewStat = { label: string; value: number; previous: number };

export type Review = {
  range: { from: string; to: string };
  headline: string;
  stats: ReviewStat[];
  wins: string[];
  watch: string[];
  next: string[];
  /** The whole review as plain text, for copying. */
  text: string;
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * The last seven days against the seven before, written up as a short review.
 * Rule-based: each line comes from a named count, nothing else.
 */
export function weeklyReview(input: ReviewInput): Review {
  const { apps, events, today } = input;
  const touches = (input.touches ?? []).filter((t) => t.kind !== "note");
  const practice = input.practice ?? [];
  const from = addDays(today, -6);
  const prevFrom = addDays(today, -13);
  const prevTo = addDays(today, -7);
  const inThis = (d: string | null) => !!d && d >= from && d <= today;
  const inPrev = (d: string | null) => !!d && d >= prevFrom && d <= prevTo;

  const js = journeys(apps, events);
  const count = (pick: (j: Journey) => string | null, inRange: (d: string | null) => boolean) =>
    js.filter((j) => inRange(pick(j))).length;
  const interviewEvents = events.filter((e) => e.kind === "interview").map((e) => day(e.occurs_at));

  const stats: ReviewStat[] = [
    { label: "Applications sent", value: count((j) => j.appliedOn, inThis), previous: count((j) => j.appliedOn, inPrev) },
    {
      label: "Interviews",
      value: interviewEvents.filter((d) => inThis(d)).length,
      previous: interviewEvents.filter((d) => inPrev(d)).length,
    },
    {
      label: "Conversations",
      value: touches.filter((t) => inThis(t.occurs_on)).length,
      previous: touches.filter((t) => inPrev(t.occurs_on)).length,
    },
    {
      label: "Practice answers",
      value: practice.filter((d) => inThis(day(d))).length,
      previous: practice.filter((d) => inPrev(day(d))).length,
    },
  ];

  const offers = js.filter((j) => inThis(j.offerOn));
  const movedToInterview = js.filter((j) => inThis(j.interviewOn));
  const rejections = js.filter((j) => inThis(j.rejectedOn));
  const stuck = stalled(apps, events, today);
  const upcoming = interviewEvents.filter((d) => d > today && d <= addDays(today, 7)).length;

  const wins: string[] = [];
  for (const o of offers) wins.push(sentence(`Offer from ${o.app.company} for ${o.app.role}`));
  if (movedToInterview.length)
    wins.push(
      sentence(`${plural(movedToInterview.length, "application")} moved to interviews: ${movedToInterview.map((j) => j.app.company).join(", ")}`),
    );
  const [sent, , talks, reps] = stats;
  if (sent.value > 0 && sent.value >= sent.previous)
    wins.push(
      `${plural(sent.value, "application")} sent${
        sent.value > sent.previous && sent.previous ? `, up from ${sent.previous}` : sent.previous ? ", as many as last week" : ""
      }.`,
    );
  if (talks.value > 0) wins.push(`${plural(talks.value, "conversation")} with your network.`);
  if (reps.value > 0) wins.push(`${plural(reps.value, "practice answer")} recorded.`);

  const watch: string[] = [];
  if (rejections.length) watch.push(`${plural(rejections.length, "rejection")} this week. Each one closes a loop; note what you learned on the job page.`);
  if (stuck.length)
    watch.push(
      `${plural(stuck.length, "application")} with no movement for three weeks or more${
        stuck.length <= 3 ? `: ${stuck.map((s) => s.app.company).join(", ")}` : ""
      }`.replace(/\.?$/, "."),
    );
  if (sent.value === 0 && sent.previous > 0) watch.push(`No applications sent this week, after ${sent.previous} the week before.`);
  if (sent.value < sent.previous && sent.value > 0) watch.push(`Fewer applications than last week (${sent.value} vs ${sent.previous}).`);

  const next: string[] = [];
  if (upcoming) next.push(`Prepare for ${plural(upcoming, "interview")} in the next seven days.`);
  if (input.followUpsDue) next.push(`Follow up with ${plural(input.followUpsDue, "contact")} who ${input.followUpsDue === 1 ? "is" : "are"} due.`);
  if (stuck.length) next.push(`Send a polite check-in on ${stuck[0].app.company.replace(/\.$/, "")}, or close it out.`);
  if (input.tasksDue) next.push(`Clear ${plural(input.tasksDue, "task")} due this week.`);
  const wishlist = js.filter((j) => j.app.status === "wishlist").length;
  if (wishlist && sent.value < 3) next.push(`Apply to ${Math.min(3, wishlist)} from your wishlist of ${wishlist}.`);
  if (reps.value === 0 && (upcoming || js.some((j) => j.app.status === "interviewing")))
    next.push("Practise two answers before your next interview.");
  if (!next.length) next.push("Save three roles you would genuinely want, and send one application.");

  const total = stats.reduce((s, x) => s + x.value, 0);
  const headline = offers.length
    ? `A week with ${plural(offers.length, "offer")} in it.`
    : movedToInterview.length
      ? `Momentum: ${plural(movedToInterview.length, "new interview stage")} this week.`
      : total === 0
        ? "A quiet week. One small step gets things moving again."
        : sent.value > sent.previous
          ? "More applications out than last week."
          : "Steady week. Here is where things stand.";

  const lines = [
    `Weekly review, ${from} to ${today}`,
    headline,
    "",
    ...stats.map((s) => `${s.label}: ${s.value} (previous week ${s.previous})`),
    ...(wins.length ? ["", "Went well", ...wins.map((w) => `- ${w}`)] : []),
    ...(watch.length ? ["", "Keep an eye on", ...watch.map((w) => `- ${w}`)] : []),
    "",
    "Next week",
    ...next.map((w) => `- ${w}`),
  ];

  return { range: { from, to: today }, headline, stats, wins, watch, next, text: lines.join("\n") };
}

/** End with exactly one full stop, even after a name like "Tidewater Co.". */
const sentence = (s: string) => s.replace(/\.?$/, ".");

function latest(a: string | null, b: string | null) {
  if (!a) return b;
  if (!b) return a;
  return a > b ? a : b;
}

function median(xs: number[]) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}
