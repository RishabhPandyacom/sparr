"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, Columns3, Filter, Plus, Search, Table2, X, Bookmark } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api/client";
import type { AppStatus, Application, SavedView } from "@/lib/api/types";
import { PRIORITIES, STATUSES, WORK_MODES } from "@/lib/jobs/model";
import {
  allTags,
  applyQuery,
  DEFAULT_QUERY,
  isFiltered,
  parseQuery,
  serializeQuery,
  SORTS,
  type JobQuery,
  type JobView,
} from "@/lib/jobs/query";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BoardView } from "./board-view";
import { CalendarView } from "./calendar-view";
import { CaptureDialog } from "./capture-dialog";
import { TableView } from "./table-view";

const VIEWS: { id: JobView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "board", label: "Board", icon: Columns3 },
  { id: "table", label: "Table", icon: Table2 },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
];

const chip =
  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20 [&_svg]:size-3.5";

export function JobsWorkspace({
  initial,
  initialViews,
  initialQuery,
  startOpen = false,
}: {
  initial: Application[];
  initialViews: SavedView[];
  initialQuery: string;
  startOpen?: boolean;
}) {
  const [apps, setApps] = useState(initial);
  const [views, setViews] = useState(initialViews);
  const [query, setQuery] = useState<JobQuery>(() => parseQuery(initialQuery));
  const [capture, setCapture] = useState<{ open: boolean; status: AppStatus }>({ open: startOpen, status: "wishlist" });
  const [naming, setNaming] = useState(false);
  const [viewName, setViewName] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  const qs = serializeQuery(query);
  // Keep the URL in step so a view can be bookmarked, shared or saved.
  useEffect(() => {
    const url = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
    if (url !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", url);
  }, [qs]);

  // "/" focuses search, as in most list tools.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !t.closest("input, textarea, select, [contenteditable]")) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const shown = useMemo(() => applyQuery(apps, query), [apps, query]);
  const tags = useMemo(() => allTags(apps), [apps]);
  const filtered = isFiltered(query);
  const update = (patch: Partial<JobQuery>) => setQuery((q) => ({ ...q, ...patch }));
  const activeView = views.find((v) => v.query === qs);
  const filterCount = query.status.length + query.tags.length + (query.priority ? 1 : 0) + (query.mode ? 1 : 0);

  async function move(app: Application, status: AppStatus) {
    const previous = apps;
    setApps((list) => list.map((a) => (a.id === app.id ? { ...a, status } : a)));
    try {
      const updated = await api<Application>(`/api/applications/${app.id}`, { method: "PATCH", json: { status } });
      setApps((list) => list.map((a) => (a.id === app.id ? updated : a)));
    } catch (err) {
      setApps(previous);
      toast.error(err instanceof ApiError ? err.message : "Couldn't move that job.");
    }
  }

  async function saveView(ev: React.FormEvent) {
    ev.preventDefault();
    const name = viewName.trim();
    if (!name) return;
    try {
      const v = await api<SavedView>("/api/views", { method: "POST", json: { name, query: qs } });
      setViews((list) => [...list, v]);
      setNaming(false);
      setViewName("");
      toast.success(`Saved “${v.name}”`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't save the view.");
    }
  }

  async function deleteView(v: SavedView) {
    setViews((list) => list.filter((x) => x.id !== v.id));
    try {
      await api(`/api/views/${v.id}`, { method: "DELETE" });
    } catch {
      setViews((list) => [...list, v]);
      toast.error("Couldn't delete the view.");
    }
  }

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <div>
      {/* Saved views */}
      <div className="-mx-4 mb-3 flex items-center gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <button
          type="button"
          onClick={() => setQuery({ ...DEFAULT_QUERY, view: query.view })}
          aria-pressed={!filtered && !activeView}
          className={cn(chip, !filtered && !activeView ? "border-fg bg-fg text-white" : "border-line-2 bg-white text-fg-2 hover:bg-paper")}
        >
          All jobs <span className="tabular-nums opacity-70">{apps.length}</span>
        </button>
        {views.map((v) => {
          const on = activeView?.id === v.id;
          return (
            <span key={v.id} className={cn(chip, "gap-0 p-0", on ? "border-fg bg-fg text-white" : "border-line-2 bg-white text-fg-2")}>
              <button type="button" aria-pressed={on} onClick={() => setQuery(parseQuery(v.query))} className="h-full rounded-l-full pr-1.5 pl-3 hover:opacity-80">
                {v.name}
              </button>
              <button
                type="button"
                aria-label={`Delete view ${v.name}`}
                onClick={() => deleteView(v)}
                className="grid h-full place-items-center rounded-r-full pr-2.5 pl-1 opacity-60 hover:opacity-100"
              >
                <X />
              </button>
            </span>
          );
        })}
        {naming ? (
          <form onSubmit={saveView} className="flex shrink-0 items-center gap-1">
            <label htmlFor="view-name" className="sr-only">
              View name
            </label>
            <input
              id="view-name"
              autoFocus
              value={viewName}
              maxLength={60}
              onChange={(e) => setViewName(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setNaming(false)}
              placeholder="Name this view"
              className="h-8 w-40 rounded-full border border-brand bg-white px-3 text-[13px] outline-none ring-4 ring-brand/15"
            />
            <button type="submit" className={cn(chip, "border-fg bg-fg text-white")}>
              Save
            </button>
            <button type="button" onClick={() => setNaming(false)} className={cn(chip, "border-transparent text-fg-3 hover:text-fg")}>
              Cancel
            </button>
          </form>
        ) : (
          (filtered || query.sort !== DEFAULT_QUERY.sort || query.view !== DEFAULT_QUERY.view) &&
          !activeView &&
          views.length < 20 && (
            <button type="button" onClick={() => setNaming(true)} className={cn(chip, "border-dashed border-line-2 text-fg-3 hover:text-fg")}>
              <Bookmark /> Save view
            </button>
          )
        )}
      </div>

      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Layout" className="flex rounded-full bg-paper-2 p-0.5">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={query.view === v.id}
              onClick={() => update({ view: v.id })}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors",
                query.view === v.id ? "bg-white text-fg shadow-[0_1px_2px_rgb(23_21_18/0.08)]" : "text-fg-3 hover:text-fg-2",
              )}
            >
              <v.icon className="size-3.5" />
              <span className="max-sm:sr-only">{v.label}</span>
            </button>
          ))}
        </div>

        <div className="relative order-last w-full sm:order-none sm:w-56">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-fg-3" aria-hidden />
          <label htmlFor="jobs-search" className="sr-only">
            Search jobs
          </label>
          <input
            ref={searchRef}
            id="jobs-search"
            type="search"
            value={query.q}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Search company, role, tag"
            className="h-9 w-full rounded-full border border-line-2 bg-white pr-8 pl-8 text-[13px] outline-none placeholder:text-fg-3 focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15 [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded border border-line px-1 text-[10px] text-fg-3 max-sm:hidden">/</kbd>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger className={cn(chip, "h-9", filterCount ? "border-fg bg-fg text-white" : "border-line-2 bg-white text-fg-2 hover:bg-paper")}>
            <Filter /> Filter{filterCount ? <span className="tabular-nums">· {filterCount}</span> : null}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-[70vh] w-60 overflow-y-auto">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Stage</DropdownMenuLabel>
              {STATUSES.map((s) => (
                <DropdownMenuCheckboxItem key={s.status} checked={query.status.includes(s.status)} onCheckedChange={() => update({ status: toggle(query.status, s.status) })}>
                  <span className={cn("size-2 rounded-full", s.dot)} aria-hidden />
                  {s.label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Priority</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={String(query.priority)} onValueChange={(v) => update({ priority: Number(v) })}>
                {PRIORITIES.map((p) => (
                  <DropdownMenuRadioItem key={p.value} value={String(p.value)}>
                    {p.value === 0 ? "Any" : p.value === 3 ? "High" : `${p.label} or higher`}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Work mode</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={query.mode ?? ""} onValueChange={(v) => update({ mode: (v || null) as JobQuery["mode"] })}>
                <DropdownMenuRadioItem value="">Any</DropdownMenuRadioItem>
                {WORK_MODES.map((m) => (
                  <DropdownMenuRadioItem key={m.value} value={m.value}>
                    {m.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
            {tags.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Tags (all must match)</DropdownMenuLabel>
                  {tags.slice(0, 20).map((t) => (
                    <DropdownMenuCheckboxItem key={t} checked={query.tags.includes(t)} onCheckedChange={() => update({ tags: toggle(query.tags, t) })}>
                      {t}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuGroup>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {query.view !== "calendar" && (
          <label className="relative">
            <span className="sr-only">Sort by</span>
            <select
              value={`${query.sort}:${query.dir}`}
              onChange={(e) => {
                const [sort, dir] = e.target.value.split(":");
                update({ sort: sort as JobQuery["sort"], dir: dir as JobQuery["dir"] });
              }}
              className="h-9 cursor-pointer rounded-full border border-line-2 bg-white px-3 text-[13px] font-medium text-fg-2 outline-none hover:bg-paper focus-visible:ring-4 focus-visible:ring-brand/20"
            >
              {SORTS.map((s) => (
                <option key={s.key} value={`${s.key}:${s.dir}`}>
                  {s.label}
                </option>
              ))}
              {!SORTS.some((s) => s.key === query.sort && s.dir === query.dir) && (
                <option value={`${query.sort}:${query.dir}`}>
                  {SORTS.find((s) => s.key === query.sort)?.label} (reversed)
                </option>
              )}
            </select>
          </label>
        )}

        {filtered && (
          <button type="button" onClick={() => setQuery({ ...DEFAULT_QUERY, view: query.view, sort: query.sort, dir: query.dir })} className="text-[13px] font-medium text-fg-3 hover:text-fg">
            Clear
          </button>
        )}

        <Button className="ml-auto" onClick={() => setCapture({ open: true, status: "wishlist" })}>
          <Plus /> Add job
        </Button>
      </div>

      {filtered && (
        <p className="mb-3 text-[13px] text-fg-3" aria-live="polite">
          Showing {shown.length} of {apps.length}
        </p>
      )}

      {apps.length === 0 ? (
        <EmptyState onAdd={() => setCapture({ open: true, status: "wishlist" })} />
      ) : shown.length === 0 && query.view !== "calendar" ? (
        <div className="rounded-2xl border border-dashed border-line-2 bg-white/60 p-10 text-center">
          <p className="text-sm text-fg-2">No jobs match these filters.</p>
          <button type="button" onClick={() => setQuery({ ...DEFAULT_QUERY, view: query.view })} className="mt-2 text-sm font-medium text-brand hover:underline">
            Clear filters
          </button>
        </div>
      ) : query.view === "table" ? (
        <TableView apps={shown} query={query} onSort={(sort, dir) => update({ sort, dir })} onMove={move} />
      ) : query.view === "calendar" ? (
        <CalendarView apps={shown} filtered={filtered} />
      ) : (
        <BoardView apps={shown} onMove={move} onAdd={(status) => setCapture({ open: true, status })} />
      )}

      <CaptureDialog
        key={capture.status}
        open={capture.open}
        defaultStatus={capture.status}
        onOpenChange={(open) => setCapture((c) => ({ ...c, open }))}
        onCreated={(a) => setApps((list) => [a, ...list])}
      />
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-2 bg-white/60 px-6 py-14 text-center">
      <h2 className="text-lg font-semibold tracking-[-0.01em]">Your job search starts here</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-fg-2">
        Paste a job ad and Sparr pulls out the company, role, pay and closing date. Then track rounds, tasks and notes for each one.
      </p>
      <Button className="mt-5" onClick={onAdd}>
        <Plus /> Add your first job
      </Button>
    </div>
  );
}
