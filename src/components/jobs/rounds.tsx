"use client";

import { useState } from "react";
import { CalendarClock, MapPin, Phone, Plus, Trash2, Video, ClipboardList, PenLine } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api/client";
import type { JobEvent } from "@/lib/api/types";
import { formatInstant, fromLocalInput, toLocalInput, useHydrated } from "@/lib/jobs/dates";
import { cn } from "@/lib/utils";
import { Hint, inputCls, MiniButton, Panel } from "./kit";

export const ROUND_FORMATS = [
  { value: "phone", label: "Phone", icon: Phone },
  { value: "video", label: "Video", icon: Video },
  { value: "onsite", label: "On-site", icon: MapPin },
  { value: "assessment", label: "Assessment", icon: ClipboardList },
] as const;

type Draft = { title: string; when: string; format: string; with: string; body: string };
const empty: Draft = { title: "", when: "", format: "video", with: "", body: "" };

const metaStr = (e: JobEvent, k: string) => (typeof e.meta?.[k] === "string" ? (e.meta[k] as string) : "");

/** Interview rounds: scheduled events on the job, oldest first. */
export function RoundsPanel({
  applicationId,
  rounds,
  onChange,
}: {
  applicationId: string;
  rounds: JobEvent[];
  onChange: () => Promise<void>;
}) {
  const hydrated = useHydrated();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const sorted = [...rounds].sort((a, b) => a.occurs_at.localeCompare(b.occurs_at));
  const now = hydrated ? new Date().toISOString() : null;

  async function remove(e: JobEvent) {
    if (!window.confirm(`Delete “${e.title}”?`)) return;
    try {
      await api(`/api/applications/${applicationId}/events/${e.id}`, { method: "DELETE" });
      await onChange();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't delete the round.");
    }
  }

  return (
    <Panel
      title="Interview rounds"
      icon={CalendarClock}
      id="rounds"
      action={
        editing !== "new" && (
          <MiniButton onClick={() => setEditing("new")}>
            <Plus /> Add round
          </MiniButton>
        )
      }
    >
      {sorted.length === 0 && editing !== "new" && (
        <Hint>Log each screen, interview and assessment here. Upcoming ones also show on Today.</Hint>
      )}

      {sorted.length > 0 && (
        <ol className="relative flex flex-col">
          {sorted.map((e, i) => {
            if (editing === e.id) {
              return (
                <li key={e.id} className="py-2">
                  <RoundForm
                    applicationId={applicationId}
                    round={e}
                    onDone={async (saved) => {
                      setEditing(null);
                      if (saved) await onChange();
                    }}
                  />
                </li>
              );
            }
            const fmt = ROUND_FORMATS.find((f) => f.value === metaStr(e, "format"));
            const Icon = fmt?.icon ?? CalendarClock;
            const upcoming = now ? e.occurs_at > now : false;
            const withWhom = metaStr(e, "with");
            return (
              <li key={e.id} className="group relative flex gap-3 pb-4 last:pb-0">
                {i < sorted.length - 1 && <span className="absolute top-9 bottom-0 left-[15px] w-px bg-line" aria-hidden />}
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-full border",
                    upcoming ? "border-brand/30 bg-brand-soft text-brand" : "border-line bg-paper text-fg-3",
                  )}
                  aria-hidden
                >
                  <Icon className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {e.title}
                        {upcoming && (
                          <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 align-middle text-[11px] font-medium text-brand-2">
                            Upcoming
                          </span>
                        )}
                      </p>
                      <p className="text-[13px] text-fg-3" suppressHydrationWarning>
                        {hydrated ? formatInstant(e.occurs_at) : " "}
                        {fmt ? ` · ${fmt.label}` : ""}
                        {withWhom ? ` · with ${withWhom}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-0.5 opacity-100 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                      <button
                        type="button"
                        aria-label={`Edit ${e.title}`}
                        onClick={() => setEditing(e.id)}
                        className="grid size-7 place-items-center rounded-md text-fg-3 hover:bg-paper-2 hover:text-fg"
                      >
                        <PenLine className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${e.title}`}
                        onClick={() => remove(e)}
                        className="grid size-7 place-items-center rounded-md text-fg-3 hover:bg-paper-2 hover:text-[#b4233c]"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  {e.body && <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-fg-2">{e.body}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {editing === "new" && (
        <div className={cn(sorted.length > 0 && "mt-4 border-t border-line pt-4")}>
          <RoundForm
            applicationId={applicationId}
            defaultTitle={sorted.length ? `Round ${sorted.length + 1}` : "Phone screen"}
            onDone={async (saved) => {
              setEditing(null);
              if (saved) await onChange();
            }}
          />
        </div>
      )}
    </Panel>
  );
}

function RoundForm({
  applicationId,
  round,
  defaultTitle = "",
  onDone,
}: {
  applicationId: string;
  round?: JobEvent;
  defaultTitle?: string;
  onDone: (saved: boolean) => void;
}) {
  const [d, setD] = useState<Draft>(() =>
    round
      ? {
          title: round.title,
          when: toLocalInput(round.occurs_at),
          format: metaStr(round, "format") || "video",
          with: metaStr(round, "with"),
          body: round.body ?? "",
        }
      : { ...empty, title: defaultTitle },
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setD((x) => ({ ...x, [k]: e.target.value }));
  const idp = round?.id ?? "new";

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!d.title.trim()) return setError("Give the round a name.");
    if (!d.when) return setError("When is it?");
    setError(null);
    setPending(true);
    const json = {
      title: d.title.trim(),
      occurs_at: fromLocalInput(d.when),
      body: d.body.trim() || null,
      meta: { format: d.format, ...(d.with.trim() ? { with: d.with.trim() } : {}) },
    };
    try {
      if (round) {
        await api(`/api/applications/${applicationId}/events/${round.id}`, { method: "PATCH", json });
      } else {
        await api(`/api/applications/${applicationId}/events`, { method: "POST", json: { kind: "interview", ...json } });
      }
      onDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save the round.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl border border-line bg-paper/50 p-3.5" noValidate>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Round" id={`r-title-${idp}`}>
          <input id={`r-title-${idp}`} value={d.title} onChange={set("title")} maxLength={120} className={inputCls} placeholder="Technical interview" />
        </Field>
        <Field label="When" id={`r-when-${idp}`}>
          <input id={`r-when-${idp}`} type="datetime-local" value={d.when} onChange={set("when")} className={inputCls} />
        </Field>
        <Field label="Format" id={`r-format-${idp}`}>
          <select id={`r-format-${idp}`} value={d.format} onChange={set("format")} className={inputCls}>
            {ROUND_FORMATS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="With" id={`r-with-${idp}`}>
          <input id={`r-with-${idp}`} value={d.with} onChange={set("with")} maxLength={120} className={inputCls} placeholder="Names or panel (optional)" />
        </Field>
      </div>
      <Field label="Notes" id={`r-body-${idp}`}>
        <textarea
          id={`r-body-${idp}`}
          value={d.body}
          onChange={set("body")}
          rows={3}
          maxLength={4000}
          placeholder="Prep, questions they asked, how it went"
          className={cn(inputCls, "h-auto py-2 leading-relaxed")}
        />
      </Field>
      {error && (
        <p role="alert" className="text-sm text-[#b4233c]">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <MiniButton onClick={() => onDone(false)}>Cancel</MiniButton>
        <MiniButton tone="solid" type="submit" disabled={pending}>
          {pending ? "Saving…" : round ? "Save round" : "Add round"}
        </MiniButton>
      </div>
    </form>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-fg-2">
        {label}
      </label>
      {children}
    </div>
  );
}
