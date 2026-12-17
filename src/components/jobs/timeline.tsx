"use client";

import { useState } from "react";
import { ArrowRightLeft, CalendarClock, CheckCircle2, History, Pencil, Plus, StickyNote, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api/client";
import type { JobEvent, JobEventKind } from "@/lib/api/types";
import { useNow } from "@/lib/jobs/dates";
import { cn } from "@/lib/utils";
import { MiniButton, Panel } from "./kit";

const ICON: Record<JobEventKind, React.ComponentType<{ className?: string }>> = {
  created: Plus,
  status: ArrowRightLeft,
  note: StickyNote,
  interview: CalendarClock,
  task: CheckCircle2,
  edit: Pencil,
};

const FILTERS = [
  { id: "all", label: "All" },
  { id: "note", label: "Notes" },
  { id: "history", label: "History" },
] as const;

function relative(iso: string, now: number) {
  // `now` is floored to the minute, so something saved seconds ago can look slightly in the future.
  const s = Math.round((now - Date.parse(iso)) / 1000);
  if (s < 60) return s > -90 ? "just now" : new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short" });
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

/** Notes you write plus everything the app recorded about this job, newest first. */
export function Timeline({
  applicationId,
  events,
  onChange,
}: {
  applicationId: string;
  events: JobEvent[];
  onChange: () => Promise<void>;
}) {
  const now = useNow();
  const hydrated = now > 0;
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const list = [...events]
    .filter((e) => (filter === "all" ? true : filter === "note" ? e.kind === "note" : e.kind !== "note"))
    // Rounds sit in their own panel at their scheduled time; here they show when they were logged.
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  async function addNote(ev: React.FormEvent) {
    ev.preventDefault();
    const body = note.trim();
    if (!body) return;
    setPending(true);
    try {
      const title = body.split("\n")[0].slice(0, 120);
      await api(`/api/applications/${applicationId}/events`, { method: "POST", json: { kind: "note", title, body } });
      setNote("");
      await onChange();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't save the note.");
    } finally {
      setPending(false);
    }
  }

  async function saveEdit(e: JobEvent) {
    const body = editText.trim();
    if (!body) return;
    try {
      await api(`/api/applications/${applicationId}/events/${e.id}`, {
        method: "PATCH",
        json: { title: body.split("\n")[0].slice(0, 120), body },
      });
      setEditing(null);
      await onChange();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't save the note.");
    }
  }

  async function remove(e: JobEvent) {
    if (!window.confirm("Delete this note?")) return;
    try {
      await api(`/api/applications/${applicationId}/events/${e.id}`, { method: "DELETE" });
      await onChange();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't delete the note.");
    }
  }

  return (
    <Panel
      title="Notes & activity"
      icon={History}
      id="activity"
      action={
        <div role="tablist" aria-label="Filter activity" className="flex rounded-full bg-paper-2 p-0.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              role="tab"
              type="button"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                filter === f.id ? "bg-white text-fg shadow-[0_1px_2px_rgb(23_21_18/0.08)]" : "text-fg-3 hover:text-fg-2",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      }
    >
      <form onSubmit={addNote} className="mb-4">
        <label htmlFor="note-new" className="sr-only">
          Add a note
        </label>
        <textarea
          id="note-new"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          rows={note ? 3 : 1}
          maxLength={4000}
          placeholder="Add a note: who you spoke to, what's next"
          className="w-full resize-none rounded-xl border border-line-2 bg-white px-3 py-2 text-sm leading-relaxed outline-none placeholder:text-fg-3 focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15"
        />
        {note.trim() && (
          <div className="mt-2 flex items-center justify-end gap-3">
            <span className="hidden text-xs text-fg-3 sm:inline">⌘ Enter to save</span>
            <MiniButton tone="solid" type="submit" disabled={pending}>
              {pending ? "Saving…" : "Add note"}
            </MiniButton>
          </div>
        )}
      </form>

      {list.length === 0 ? (
        <p className="text-sm text-fg-3">{filter === "note" ? "No notes yet." : "Nothing here yet."}</p>
      ) : (
        <ol className="flex flex-col">
          {list.map((e, i) => {
            const Icon = ICON[e.kind] ?? History;
            const isNote = e.kind === "note";
            return (
              <li key={e.id} className="group relative flex gap-3 pb-3.5 last:pb-0">
                {i < list.length - 1 && <span className="absolute top-7 bottom-0 left-[11px] w-px bg-line" aria-hidden />}
                <span
                  className={cn(
                    "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full",
                    isNote ? "bg-butter text-[#7a5a00]" : "bg-paper-2 text-fg-3",
                  )}
                  aria-hidden
                >
                  <Icon className="size-3" />
                </span>
                <div className="min-w-0 flex-1">
                  {editing === e.id ? (
                    <div>
                      <label htmlFor={`note-${e.id}`} className="sr-only">
                        Edit note
                      </label>
                      <textarea
                        id={`note-${e.id}`}
                        autoFocus
                        value={editText}
                        onChange={(ev) => setEditText(ev.target.value)}
                        rows={3}
                        maxLength={4000}
                        className="w-full rounded-lg border border-line-2 bg-white px-3 py-2 text-sm outline-none focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15"
                      />
                      <div className="mt-1.5 flex justify-end gap-2">
                        <MiniButton onClick={() => setEditing(null)}>Cancel</MiniButton>
                        <MiniButton tone="solid" onClick={() => saveEdit(e)}>
                          Save
                        </MiniButton>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <p className={cn("min-w-0 text-sm", isNote ? "whitespace-pre-line text-fg" : "text-fg-2")}>
                          {isNote ? e.body ?? e.title : e.kind === "interview" ? `Round logged: ${e.title}` : e.title}
                        </p>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <time dateTime={e.created_at} className="text-xs whitespace-nowrap text-fg-3" suppressHydrationWarning>
                            {hydrated ? relative(e.created_at, now) : ""}
                          </time>
                          {isNote && (
                            <span className="flex opacity-100 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                              <button
                                type="button"
                                aria-label="Edit note"
                                onClick={() => {
                                  setEditing(e.id);
                                  setEditText(e.body ?? e.title);
                                }}
                                className="ml-1 grid size-6 place-items-center rounded-md text-fg-3 hover:bg-paper-2 hover:text-fg"
                              >
                                <Pencil className="size-3" />
                              </button>
                              <button
                                type="button"
                                aria-label="Delete note"
                                onClick={() => remove(e)}
                                className="grid size-6 place-items-center rounded-md text-fg-3 hover:bg-paper-2 hover:text-[#b4233c]"
                              >
                                <Trash2 className="size-3" />
                              </button>
                            </span>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Panel>
  );
}
