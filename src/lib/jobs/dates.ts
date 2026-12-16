/**
 * Date helpers for the job workspace.
 *
 * Two kinds of value, handled differently on purpose:
 * - calendar days ("2027-01-14": deadlines, applied dates, due dates) have no
 *   time zone, so they are formatted in UTC and never shift by a day;
 * - instants (interview rounds) are real points in time, shown in the
 *   viewer's local zone, which the server cannot know (see useHydrated).
 */
import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** False during SSR and hydration, true after: gate anything time-zone dependent on it. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

const minuteTicker = (cb: () => void) => {
  const t = setInterval(cb, 30_000);
  return () => clearInterval(t);
};

/** The current time to the minute, 0 during SSR: for "5m ago" style labels. */
export function useNow() {
  return useSyncExternalStore(
    minuteTicker,
    () => Math.floor(Date.now() / 60_000) * 60_000,
    () => 0,
  );
}

export function formatDay(ymd: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-AU", { timeZone: "UTC", ...opts });
}

/** Today's calendar date in the viewer's zone, as YYYY-MM-DD. */
export function todayYmd(now = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** Whole days from `today` to `ymd` (negative when past). */
export function daysUntil(ymd: string, today: string) {
  const toUtc = (s: string) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(ymd) - toUtc(today)) / 86_400_000);
}

export function dueLabel(ymd: string, today: string) {
  const n = daysUntil(ymd, today);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  if (n < 0) return `${-n} days ago`;
  if (n < 7) return `in ${n} days`;
  return formatDay(ymd);
}

/** Always relative, never a date: "today", "in 12 days", "3 days ago". */
export function relativeDays(ymd: string, today: string) {
  const n = daysUntil(ymd, today);
  if (n === 0 || n === 1 || n === -1) return dueLabel(ymd, today);
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}

/** ISO instant → value for <input type="datetime-local"> in the viewer's zone. */
export function toLocalInput(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function fromLocalInput(value: string) {
  return new Date(value).toISOString();
}

/** "3:46 pm" in the viewer's zone. */
export const formatTime = (iso: string) => new Date(iso).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });

export function formatInstant(iso: string) {
  return new Date(iso).toLocaleString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** The 6×7 days shown for a month, Monday first, as YYYY-MM-DD. `month` is 0-based. */
export function monthGrid(year: number, month: number): string[] {
  const first = new Date(Date.UTC(year, month, 1));
  const lead = (first.getUTCDay() + 6) % 7; // days before the 1st, Monday = 0
  const start = Date.UTC(year, month, 1 - lead);
  return Array.from({ length: 42 }, (_, i) => new Date(start + i * 86_400_000).toISOString().slice(0, 10));
}

/** An instant → the calendar day it falls on in the viewer's zone. */
export const localYmd = (iso: string) => todayYmd(new Date(iso));
