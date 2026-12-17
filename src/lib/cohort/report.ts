/**
 * The placement report for a cohort admin. Pure: snapshots in, numbers out.
 *
 * Only members who chose to share are in the data at all, so every figure here
 * describes "members sharing", never the whole cohort. Rates are withheld below
 * MIN_SAMPLE sharing members: a percentage of three people is an anecdote.
 */
import { daysUntil } from "@/lib/jobs/dates";
import { MIN_SAMPLE } from "@/lib/insights/funnel";

export type Snapshot = {
  member_id: string;
  display_name: string;
  wishlist: number;
  applied: number;
  interviewing: number;
  offer: number;
  rejected: number;
  accepted: number;
  interviews_30d: number;
  practice_30d: number;
  last_active_on: string | null;
};

export type ReportMember = { id: string; role: "admin" | "member"; joined_at: string | null; sharing: boolean };

export const STALE_DAYS = 21;

/** Jobs that are, or were, an application: everything except an unsent wishlist. */
export const submitted = (s: Snapshot) => s.applied + s.interviewing + s.offer + s.rejected + s.accepted;
const reachedInterview = (s: Snapshot) => s.interviewing + s.offer + s.accepted > 0 || s.interviews_30d > 0;

export type CohortSummary = {
  members: number;
  sharing: number;
  /** 0–1, null when the cohort has no members. */
  shareRate: number | null;
  applying: number;
  interviewing: number;
  withOffer: number;
  placed: number;
  applications: number;
  interviews30d: number;
  practice30d: number;
  /** True when there are enough sharing members for the percentages to mean something. */
  ratesShown: boolean;
};

export function summarize(snapshots: Snapshot[], memberCount: number): CohortSummary {
  const n = snapshots.length;
  return {
    members: memberCount,
    sharing: n,
    shareRate: memberCount > 0 ? n / memberCount : null,
    applying: snapshots.filter((s) => submitted(s) > 0).length,
    interviewing: snapshots.filter(reachedInterview).length,
    withOffer: snapshots.filter((s) => s.offer + s.accepted > 0).length,
    placed: snapshots.filter((s) => s.accepted > 0).length,
    applications: snapshots.reduce((t, s) => t + submitted(s), 0),
    interviews30d: snapshots.reduce((t, s) => t + s.interviews_30d, 0),
    practice30d: snapshots.reduce((t, s) => t + s.practice_30d, 0),
    ratesShown: n >= MIN_SAMPLE,
  };
}

/** A percentage string, or null while the sample is too small. */
export function rate(part: number, whole: number): string | null {
  if (whole < MIN_SAMPLE) return null;
  return `${Math.round((part / whole) * 100)}%`;
}

export type Nudge = { member: Snapshot; reason: string };

/**
 * Sharing members who may want a conversation: none applied yet, or quiet for
 * three weeks. Anyone already placed is left alone. A nudge is a prompt to
 * reach out, not a judgement.
 */
export function needsNudge(snapshots: Snapshot[], today: string): Nudge[] {
  const out: Nudge[] = [];
  for (const s of snapshots) {
    if (s.accepted > 0) continue;
    const quiet = s.last_active_on ? -daysUntil(s.last_active_on, today) : null;
    if (submitted(s) === 0 && s.interviews_30d === 0) {
      out.push({ member: s, reason: "Has not applied to anything yet" });
    } else if (quiet !== null && quiet >= STALE_DAYS) {
      out.push({ member: s, reason: `No activity for ${quiet} days` });
    }
  }
  return out.sort((a, b) => a.member.display_name.localeCompare(b.member.display_name));
}

export type Stage = "Placed" | "Offer" | "Interviewing" | "Applying" | "Getting started";

export function stageOf(s: Snapshot): Stage {
  if (s.accepted > 0) return "Placed";
  if (s.offer > 0) return "Offer";
  if (s.interviewing > 0) return "Interviewing";
  if (submitted(s) > 0) return "Applying";
  return "Getting started";
}

const CSV_COLUMNS: [string, (s: Snapshot) => string | number][] = [
  ["Name", (s) => s.display_name],
  ["Stage", stageOf],
  ["Wishlist", (s) => s.wishlist],
  ["Applied", (s) => s.applied],
  ["Interviewing", (s) => s.interviewing],
  ["Offers", (s) => s.offer],
  ["Rejected", (s) => s.rejected],
  ["Accepted", (s) => s.accepted],
  ["Interviews (30 days)", (s) => s.interviews_30d],
  ["Practice answers (30 days)", (s) => s.practice_30d],
  ["Last active", (s) => s.last_active_on ?? ""],
];

/** A spreadsheet opens "=cmd|..." as a formula: prefix such cells so they stay text. */
export function csvCell(value: string | number): string {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(snapshots: Snapshot[]): string {
  const head = CSV_COLUMNS.map(([name]) => csvCell(name)).join(",");
  const rows = [...snapshots]
    .sort((a, b) => a.display_name.localeCompare(b.display_name))
    .map((s) => CSV_COLUMNS.map(([, get]) => csvCell(get(s))).join(","));
  return [head, ...rows].join("\r\n") + "\r\n";
}
