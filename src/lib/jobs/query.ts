/**
 * What the applications workspace is showing, as a value that round-trips
 * through the URL. A saved view is just one of these, serialised.
 */
import type { AppStatus, Application, WorkMode } from "@/lib/api/types";
import { STATUSES } from "./model";

export type JobView = "table" | "board" | "calendar";
export type SortKey = "updated" | "company" | "deadline" | "priority" | "applied" | "salary";

export type JobQuery = {
  view: JobView;
  q: string;
  status: AppStatus[];
  tags: string[];
  /** Minimum priority, 0 = any. */
  priority: number;
  mode: WorkMode | null;
  sort: SortKey;
  dir: "asc" | "desc";
};

export const DEFAULT_QUERY: JobQuery = {
  view: "board",
  q: "",
  status: [],
  tags: [],
  priority: 0,
  mode: null,
  sort: "updated",
  dir: "desc",
};

export const SORTS: { key: SortKey; label: string; dir: "asc" | "desc" }[] = [
  { key: "updated", label: "Last updated", dir: "desc" },
  { key: "deadline", label: "Closing soonest", dir: "asc" },
  { key: "priority", label: "Priority", dir: "desc" },
  { key: "applied", label: "Date applied", dir: "desc" },
  { key: "salary", label: "Salary", dir: "desc" },
  { key: "company", label: "Company A–Z", dir: "asc" },
];

const VIEWS: JobView[] = ["table", "board", "calendar"];
const STATUS_SET = new Set<string>(STATUSES.map((s) => s.status));
const MODES = new Set<string>(["onsite", "hybrid", "remote"]);

const list = (v: string | null) =>
  (v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

/** Anything from a URL (or a saved view) → a valid query. Unknown values are dropped. */
export function parseQuery(search: string | URLSearchParams): JobQuery {
  const p = typeof search === "string" ? new URLSearchParams(search.replace(/^\?/, "")) : search;
  const view = p.get("view");
  const sort = p.get("sort");
  const sortDef = SORTS.find((s) => s.key === sort);
  const dir = p.get("dir");
  const priority = Number(p.get("priority"));
  const mode = p.get("mode");
  return {
    view: VIEWS.includes(view as JobView) ? (view as JobView) : DEFAULT_QUERY.view,
    q: (p.get("q") ?? "").slice(0, 100),
    status: list(p.get("status")).filter((s): s is AppStatus => STATUS_SET.has(s)),
    tags: list(p.get("tags"))
      .map((t) => t.toLowerCase())
      .slice(0, 12),
    priority: Number.isInteger(priority) && priority >= 0 && priority <= 3 ? priority : 0,
    mode: mode && MODES.has(mode) ? (mode as WorkMode) : null,
    sort: sortDef ? sortDef.key : DEFAULT_QUERY.sort,
    dir: dir === "asc" || dir === "desc" ? dir : (sortDef?.dir ?? DEFAULT_QUERY.dir),
  };
}

/** A query → the shortest search string that parses back to it. */
export function serializeQuery(q: JobQuery): string {
  const p = new URLSearchParams();
  if (q.view !== DEFAULT_QUERY.view) p.set("view", q.view);
  if (q.q.trim()) p.set("q", q.q.trim());
  if (q.status.length) p.set("status", q.status.join(","));
  if (q.tags.length) p.set("tags", q.tags.join(","));
  if (q.priority) p.set("priority", String(q.priority));
  if (q.mode) p.set("mode", q.mode);
  if (q.sort !== DEFAULT_QUERY.sort) p.set("sort", q.sort);
  const natural = SORTS.find((s) => s.key === q.sort)?.dir;
  if (q.dir !== natural) p.set("dir", q.dir);
  return p.toString();
}

/** True when the query narrows the list (search or a filter is set). */
export function isFiltered(q: JobQuery) {
  return !!(q.q.trim() || q.status.length || q.tags.length || q.priority || q.mode);
}

const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function matches(a: Application, q: JobQuery): boolean {
  if (q.status.length && !q.status.includes(a.status)) return false;
  if (q.mode && a.work_mode !== q.mode) return false;
  if (q.priority && (a.priority ?? 0) < q.priority) return false;
  if (q.tags.length && !q.tags.every((t) => (a.tags ?? []).includes(t))) return false;
  const terms = fold(q.q).split(/\s+/).filter(Boolean);
  if (terms.length) {
    const hay = fold([a.company, a.role, a.location, a.source, ...(a.tags ?? [])].filter(Boolean).join(" "));
    if (!terms.every((t) => hay.includes(t))) return false;
  }
  return true;
}

/** Sort value; null always sorts last whichever the direction. */
function key(a: Application, k: SortKey): string | number | null {
  switch (k) {
    case "updated":
      return a.updated_at || a.created_at;
    case "company":
      return a.company.toLowerCase();
    case "deadline":
      return a.deadline;
    case "priority":
      return a.priority ?? 0;
    case "applied":
      return a.applied_on;
    case "salary":
      return a.salary_max ?? a.salary_min;
  }
}

export function applyQuery(apps: Application[], q: JobQuery): Application[] {
  const sign = q.dir === "asc" ? 1 : -1;
  return apps
    .filter((a) => matches(a, q))
    .sort((a, b) => {
      const x = key(a, q.sort);
      const y = key(b, q.sort);
      if (x === y) return a.company.localeCompare(b.company);
      if (x == null) return 1;
      if (y == null) return -1;
      return (x < y ? -1 : 1) * sign;
    });
}

/** Every tag in use, most common first: feeds the tag filter. */
export function allTags(apps: Application[]): string[] {
  const n = new Map<string, number>();
  for (const a of apps) for (const t of a.tags ?? []) n.set(t, (n.get(t) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
}
