/**
 * Rule-based logic behind the "Today" home. Pure and deterministic so every
 * nudge on that page can be explained (and is tested).
 */
import type { Agenda, Application, AppStatus, JobRef } from "@/lib/api/types";
import { STATUSES } from "@/lib/jobs/model";

export const PIPELINE = STATUSES.map(({ status, label, dot }) => ({ status, label, tone: dot }));

export function pipelineCounts(apps: Pick<Application, "status">[]) {
  const counts = Object.fromEntries(PIPELINE.map((p) => [p.status, 0])) as Record<AppStatus, number>;
  for (const a of apps) if (a.status in counts) counts[a.status] += 1;
  return counts;
}

export type SetupState = {
  hasResume: boolean;
  hasPlan: boolean;
  hasApplication: boolean;
  hasInterview: boolean;
  hasLetter: boolean;
};

export type SetupStep = { id: keyof SetupState; title: string; href: string; done: boolean };

export function setupSteps(s: SetupState): SetupStep[] {
  return [
    { id: "hasResume", title: "Create your first résumé", href: "/dashboard/resumes/new", done: s.hasResume },
    { id: "hasPlan", title: "Score your readiness with a career plan", href: "/dashboard/career-plan", done: s.hasPlan },
    { id: "hasApplication", title: "Log a role you're going for", href: "/dashboard/applications?new=1", done: s.hasApplication },
    { id: "hasLetter", title: "Draft a cover letter", href: "/dashboard/cover-letters/new", done: s.hasLetter },
    { id: "hasInterview", title: "Run a practice interview", href: "/dashboard/interviews/new", done: s.hasInterview },
  ];
}

const DAY = 86_400_000;

export function daysBetween(fromIso: string, now: Date) {
  return Math.floor((now.getTime() - new Date(fromIso).getTime()) / DAY);
}

export type FollowUp = { app: Application; days: number };

/**
 * Applications sitting in "applied" for a week or more with no movement.
 * Uses the date applied when known, otherwise the last update.
 */
export function followUps(apps: Application[], now: Date, minDays = 7): FollowUp[] {
  return apps
    .filter((a) => a.status === "applied")
    .map((app) => ({ app, days: daysBetween(app.applied_on ?? app.updated_at, now) }))
    .filter((f) => f.days >= minDays)
    .sort((a, b) => b.days - a.days);
}

export function relativeTime(iso: string, now: Date): string {
  const mins = Math.round((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.round(days / 30);
  return months <= 1 ? "a month ago" : `${months} months ago`;
}

export function greeting(hour: number) {
  if (hour < 5) return "Working late";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export type UpcomingItem =
  | { kind: "interview"; at: string; title: string; job: JobRef | null; href: string }
  | { kind: "deadline"; day: string; title: string; job: JobRef; href: string };

/**
 * Interview rounds still ahead and closing dates from today on, within
 * `horizonDays`, soonest first. `today` is the viewer's calendar date.
 */
export function upcoming(agenda: Agenda, now: Date, today: string, horizonDays = 14): UpcomingItem[] {
  const end = now.getTime() + horizonDays * DAY;
  const [y, m, d] = today.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m - 1, d + horizonDays)).toISOString().slice(0, 10);
  const rounds: UpcomingItem[] = agenda.interviews
    .filter((e) => {
      const t = Date.parse(e.occurs_at);
      return t >= now.getTime() && t <= end;
    })
    .map((e) => ({ kind: "interview", at: e.occurs_at, title: e.title, job: e.job, href: `/dashboard/applications/${e.application_id}#rounds` }));
  const closing: UpcomingItem[] = agenda.deadlines
    .filter((x) => x.date >= today && x.date <= lastDay)
    .map((x) => ({ kind: "deadline", day: x.date, title: "Applications close", job: x.job, href: `/dashboard/applications/${x.job.id}` }));
  // A calendar day sorts as the start of that day in UTC: near enough to order against instants.
  const key = (i: UpcomingItem) => (i.kind === "interview" ? i.at : `${i.day}T00:00:00.000Z`);
  return [...rounds, ...closing].sort((a, b) => key(a).localeCompare(key(b)));
}
