/**
 * The daily digest: what needs you today and in the next few days, as plain
 * text a notification (or, later, an email) can carry. Pure: the caller passes
 * the agenda, network and offers it already fetched, and "now".
 *
 * Interviews are instants, so "today" and "tomorrow" are read in the caller's
 * own time zone: run this in the browser, not on a server in another zone.
 */
import type { Agenda, Contact, ContactTouch, Offer } from "@/lib/api/types";
import { daysUntil, formatDay, todayYmd } from "@/lib/jobs/dates";
import { dueFollowUps } from "@/lib/network/contacts";

export type DigestPrefs = { daily_digest: boolean; lead_days: number; include_followups: boolean };

export type DigestKind = "interview" | "task" | "deadline" | "follow-up" | "offer";

export type DigestItem = {
  kind: DigestKind;
  /** Days from today; negative when overdue. */
  inDays: number;
  text: string;
  href: string;
};

export type Digest = {
  /** One line, usable as an email subject. */
  subject: string;
  /** The notification title; unique per day, which is what keeps sending idempotent. */
  title: string;
  /** Plain text, one item per line. */
  text: string;
  items: DigestItem[];
};

export type DigestInput = {
  agenda: Agenda;
  contacts: Contact[];
  touches: ContactTouch[];
  offers: Offer[];
  prefs: Pick<DigestPrefs, "lead_days" | "include_followups">;
  now?: Date;
};

const when = (inDays: number, ymd: string) =>
  inDays < 0 ? `${-inDays} day${inDays === -1 ? "" : "s"} overdue` : inDays === 0 ? "today" : inDays === 1 ? "tomorrow" : `in ${inDays} days (${formatDay(ymd)})`;

const clock = (d: Date) => d.toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });

export function buildDigest({ agenda, contacts, touches, offers, prefs, now = new Date() }: DigestInput): Digest | null {
  const today = todayYmd(now);
  const lead = prefs.lead_days;
  const items: DigestItem[] = [];

  for (const e of agenda.interviews) {
    const at = new Date(e.occurs_at);
    if (Number.isNaN(at.getTime()) || at.getTime() < now.getTime()) continue;
    const day = todayYmd(at);
    const inDays = daysUntil(day, today);
    if (inDays > lead) continue;
    const who = e.job ? ` · ${e.job.company}` : "";
    items.push({
      kind: "interview",
      inDays,
      text: `Interview: ${e.title}${who}, ${when(inDays, day)} at ${clock(at)}`,
      href: e.job ? `/dashboard/applications/${e.job.id}` : "/dashboard/applications",
    });
  }

  for (const t of agenda.tasks) {
    if (!t.due_on) continue;
    const inDays = daysUntil(t.due_on, today);
    if (inDays > lead) continue;
    const who = t.job ? ` (${t.job.company})` : "";
    items.push({
      kind: "task",
      inDays,
      text: `Task: ${t.title}${who}, ${when(inDays, t.due_on)}`,
      href: t.job ? `/dashboard/applications/${t.job.id}` : "/dashboard",
    });
  }

  for (const d of agenda.deadlines) {
    const inDays = daysUntil(d.date, today);
    if (inDays < 0 || inDays > lead) continue;
    items.push({
      kind: "deadline",
      inDays,
      text: `Application due: ${d.job.company} (${d.job.role}), ${when(inDays, d.date)}`,
      href: `/dashboard/applications/${d.job.id}`,
    });
  }

  if (prefs.include_followups) {
    for (const { contact, followUp } of dueFollowUps(contacts, touches, today, 0)) {
      items.push({
        kind: "follow-up",
        inDays: followUp.inDays,
        text: `Follow up with ${contact.name}${contact.company ? ` (${contact.company})` : ""}, ${when(followUp.inDays, followUp.due)}`,
        href: "/dashboard/network",
      });
    }
  }

  for (const o of offers) {
    if (o.status !== "pending" || !o.decide_by) continue;
    const inDays = daysUntil(o.decide_by, today);
    if (inDays > lead) continue;
    items.push({
      kind: "offer",
      inDays,
      text: `Decide on the offer from ${o.company}, ${when(inDays, o.decide_by)}`,
      href: "/dashboard/offers",
    });
  }

  if (items.length === 0) return null;
  items.sort((a, b) => a.inDays - b.inDays || a.kind.localeCompare(b.kind));

  const overdue = items.filter((i) => i.inDays < 0).length;
  const subject =
    `${items.length} thing${items.length === 1 ? "" : "s"} for your job search` +
    (overdue ? `, ${overdue} overdue` : "");
  return {
    subject,
    title: `Your day · ${formatDay(today, { weekday: "short", day: "numeric", month: "short" })}`,
    text: items.map((i) => i.text).join("\n"),
    items,
  };
}
