"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AudioLines, BookOpen, Check, FileText, Plus, Trash2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api/client";
import type { StoryRow } from "@/lib/api/types";
import { COMPETENCIES, type CompetencyId } from "@/lib/interview/bank";
import { coverage, scoreStory, type StoryInput } from "@/lib/interview/stories";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Hint, MiniButton, inputCls } from "@/components/jobs/kit";
import { cn } from "@/lib/utils";

type Job = { id: string; label: string };
const PARTS = [
  { key: "situation", label: "Situation", hint: "Where were you, and what was going on? One or two sentences.", rows: 3 },
  { key: "task", label: "Task", hint: "What were you responsible for, or what was the goal?", rows: 2 },
  { key: "action", label: "Action", hint: "What you did, step by step, starting with “I”. The longest part.", rows: 5 },
  { key: "result", label: "Result", hint: "What changed because of you, with real numbers, and what you learned.", rows: 3 },
] as const;

const TAGGABLE = COMPETENCIES.filter((c) => c.id !== "motivation");
const label = (id: CompetencyId) => COMPETENCIES.find((c) => c.id === id)?.label ?? id;

export function StoryBank({
  initial,
  jobs,
  drafts,
  draftSource,
  initialId,
  startNew,
}: {
  initial: StoryRow[];
  jobs: Job[];
  drafts: StoryInput[];
  draftSource: string | null;
  initialId: string | null;
  startNew: boolean;
}) {
  const [stories, setStories] = useState(initial);
  const [selected, setSelected] = useState<string | null>(initialId ?? initial[0]?.id ?? null);
  const [filter, setFilter] = useState<CompetencyId | null>(null);
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const cov = useMemo(() => coverage(stories), [stories]);
  const shown = filter ? stories.filter((s) => s.competencies.includes(filter)) : stories;
  const current = stories.find((s) => s.id === selected) ?? null;
  const leftDrafts = drafts.filter((d) => !stories.some((s) => s.action.split(" [")[0] === d.action.split(" [")[0]));

  async function create(input: Partial<StoryInput> & { title: string }) {
    setBusy(true);
    try {
      const row = await api<StoryRow>("/api/stories", { method: "POST", json: input });
      setStories((list) => [row, ...list]);
      setSelected(row.id);
      return row;
    } catch (e) {
      toast.error("Couldn't add the story", { description: e instanceof ApiError ? e.message : undefined });
      return null;
    } finally {
      setBusy(false);
    }
  }

  const started = useRef(false);
  useEffect(() => {
    if (startNew && !started.current) {
      started.current = true;
      void create({ title: "Untitled story" });
    }
  }, [startNew]);

  async function addDrafts(picked: StoryInput[]) {
    for (const d of picked) await create(d);
    setDraftsOpen(false);
    if (picked.length) toast.success(`${picked.length} ${picked.length === 1 ? "draft" : "drafts"} added. Fill in the [prompts] in each.`);
  }

  async function remove(id: string) {
    const before = stories;
    setStories((list) => list.filter((s) => s.id !== id));
    setSelected((cur) => (cur === id ? (before.find((s) => s.id !== id)?.id ?? null) : cur));
    try {
      await api(`/api/stories/${id}`, { method: "DELETE" });
    } catch {
      setStories(before);
      toast.error("Couldn't delete the story");
    }
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <section aria-labelledby="coverage-h" className="rounded-2xl border border-line bg-white p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="coverage-h" className="text-[15px] font-semibold">What your stories cover</h2>
          <span className="text-[13px] text-fg-3">
            {cov.filter((c) => c.count > 0).length} of {cov.length} competencies
          </span>
          <div className="ml-auto flex flex-wrap gap-2">
            {leftDrafts.length > 0 && (
              <MiniButton tone="outline" onClick={() => setDraftsOpen(true)}>
                <Wand2 /> Draft from my résumé
              </MiniButton>
            )}
            <MiniButton tone="solid" onClick={() => create({ title: "Untitled story" })} disabled={busy}>
              <Plus /> New story
            </MiniButton>
          </div>
        </div>
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Filter by competency">
          {cov.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                aria-pressed={filter === c.id}
                onClick={() => setFilter((f) => (f === c.id ? null : c.id))}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12.5px] transition-colors outline-none focus-visible:ring-4 focus-visible:ring-brand/20",
                  filter === c.id ? "border-fg bg-fg text-white" : c.count ? "border-transparent bg-mint text-fg" : "border-dashed border-line-2 bg-white text-fg-2",
                )}
              >
                {c.label}
                <span className={cn("tabular-nums", filter === c.id ? "text-white/70" : "text-fg-3")}>{c.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {stories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-2 bg-white/60 px-6 py-14 text-center">
          <BookOpen className="mx-auto size-6 text-fg-3" />
          <p className="mt-3 text-[15px] font-medium">No stories yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-fg-2">
            Six to eight good stories answer almost every behavioural question.{" "}
            {leftDrafts.length ? "Start from your résumé: each line with a result becomes a draft." : "Start with the project you're proudest of."}
          </p>
          <div className="mt-5 flex justify-center gap-2">
            {leftDrafts.length > 0 && (
              <MiniButton tone="solid" onClick={() => setDraftsOpen(true)}>
                <Wand2 /> Draft from my résumé
              </MiniButton>
            )}
            <MiniButton tone="outline" onClick={() => create({ title: "Untitled story" })}>
              <Plus /> Write one
            </MiniButton>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
          <nav aria-label="Stories" className="min-w-0">
            <ul className="grid grid-cols-1 gap-2">
              {shown.map((s) => {
                const r = scoreStory(s);
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(s.id)}
                      aria-current={s.id === selected ? "true" : undefined}
                      className={cn(
                        "w-full rounded-xl border px-4 py-3 text-left transition-colors outline-none focus-visible:ring-4 focus-visible:ring-brand/20",
                        s.id === selected ? "border-fg bg-white shadow-[0_1px_2px_rgb(23_21_18/0.06)]" : "border-line bg-white/70 hover:bg-white",
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{s.title}</span>
                        <span className={cn("shrink-0 text-[12px] tabular-nums", r.score >= 85 ? "text-[#1f7a4d]" : "text-fg-3")}>{r.score}%</span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {s.competencies.slice(0, 3).map((c) => (
                          <span key={c} className="rounded-full bg-paper-2 px-2 py-0.5 text-[11.5px] text-fg-2">{label(c)}</span>
                        ))}
                        {r.prompts > 0 && <span className="rounded-full bg-butter px-2 py-0.5 text-[11.5px] text-fg">{r.prompts} to fill in</span>}
                      </div>
                    </button>
                  </li>
                );
              })}
              {shown.length === 0 && <Hint>No stories tagged {filter ? label(filter) : ""} yet.</Hint>}
            </ul>
          </nav>
          {current ? (
            <StoryEditor
              key={current.id}
              story={current}
              jobs={jobs}
              onSaved={(row) => setStories((list) => list.map((s) => (s.id === row.id ? row : s)))}
              onDelete={() => remove(current.id)}
            />
          ) : (
            <Hint>Pick a story to edit it.</Hint>
          )}
        </div>
      )}

      <DraftsDialog open={draftsOpen} onOpenChange={setDraftsOpen} drafts={leftDrafts} source={draftSource} onAdd={addDrafts} />
    </div>
  );
}

function StoryEditor({
  story,
  jobs,
  onSaved,
  onDelete,
}: {
  story: StoryRow;
  jobs: Job[];
  onSaved: (row: StoryRow) => void;
  onDelete: () => void;
}) {
  const [draft, setDraft] = useState(story);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const report = scoreStory(draft);

  function patch(values: Partial<StoryRow>) {
    const next = { ...draft, ...values };
    setDraft(next);
    setState("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const row = await api<StoryRow>(`/api/stories/${story.id}`, {
          method: "PATCH",
          json: {
            title: next.title.trim() || "Untitled story",
            situation: next.situation,
            task: next.task,
            action: next.action,
            result: next.result,
            competencies: next.competencies,
            application_id: next.application_id,
          },
        });
        onSaved(row);
        setState("saved");
      } catch (e) {
        setState("idle");
        toast.error("Couldn't save", { description: e instanceof ApiError ? e.message : undefined });
      }
    }, 600);
  }

  const toggle = (id: CompetencyId) =>
    patch({ competencies: draft.competencies.includes(id) ? draft.competencies.filter((c) => c !== id) : [...draft.competencies, id] });

  return (
    <section aria-labelledby="story-title-label" className="min-w-0 rounded-2xl border border-line bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <label id="story-title-label" htmlFor="story-title" className="sr-only">Story title</label>
        <input
          id="story-title"
          value={draft.title}
          onChange={(e) => patch({ title: e.target.value })}
          maxLength={120}
          className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1 py-1 text-[18px] font-semibold tracking-[-0.02em] outline-none hover:bg-paper-2 focus-visible:border-brand focus-visible:bg-white"
        />
        <span className="text-[12px] text-fg-3" aria-live="polite">
          {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : ""}
        </span>
        <Link
          href={`/dashboard/practice?story=${story.id}`}
          className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-full border border-line-2 bg-white px-3 text-[13px] font-medium text-fg hover:bg-paper [&_svg]:size-3.5"
        >
          <AudioLines /> Rehearse
        </Link>
        <MiniButton onClick={onDelete} aria-label="Delete story">
          <Trash2 />
        </MiniButton>
      </div>

      <div className="mt-4 grid gap-4">
        {PARTS.map((p) => (
          <div key={p.key}>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={`story-${p.key}`} className="text-[13px] font-semibold text-fg">{p.label}</label>
              {!report.checks.find((c) => c.id === p.key)?.ok && <span className="text-[12px] text-fg-3">{p.hint}</span>}
            </div>
            <textarea
              id={`story-${p.key}`}
              value={draft[p.key]}
              onChange={(e) => patch({ [p.key]: e.target.value })}
              rows={p.rows}
              className="mt-1.5 w-full resize-y rounded-lg border border-line-2 bg-white px-3 py-2 text-[14px] leading-[1.6] outline-none placeholder:text-fg-3 focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15"
              placeholder={p.hint}
            />
          </div>
        ))}
      </div>

      <fieldset className="mt-5">
        <legend className="text-[13px] font-semibold text-fg">What this story shows</legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {TAGGABLE.map((c) => {
            const on = draft.competencies.includes(c.id);
            const suggested = !on && report.suggested.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(c.id)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12.5px] transition-colors outline-none focus-visible:ring-4 focus-visible:ring-brand/20",
                  on ? "border-fg bg-fg text-white" : suggested ? "border-brand/40 bg-brand-soft text-fg" : "border-line-2 bg-white text-fg-2 hover:bg-paper",
                )}
              >
                {on && <Check className="size-3" aria-hidden />}
                {c.label}
                {suggested && <span className="sr-only"> (suggested)</span>}
              </button>
            );
          })}
        </div>
        {report.suggested.some((s) => !draft.competencies.includes(s)) && (
          <p className="mt-2 text-[12px] text-fg-3">Highlighted tags are suggested from the words in your story.</p>
        )}
      </fieldset>

      <div className="mt-5 grid grid-cols-1 gap-5 border-t border-line pt-5 md:grid-cols-[minmax(0,1fr)_240px]">
        <div>
          <h3 className="text-[13px] font-semibold text-fg">Checklist · {report.score}%</h3>
          <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {report.checks.map((c) => (
              <li key={c.id} className="flex items-start gap-2 text-[13px]">
                <span className={cn("mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full", c.ok ? "bg-[#1f7a4d] text-white" : "border border-line-2")}>
                  {c.ok && <Check className="size-2.5" aria-hidden />}
                </span>
                <span className={c.ok ? "text-fg-2" : "text-fg"}>
                  {c.label}
                  <span className="sr-only">{c.ok ? ": done" : `: ${c.detail}`}</span>
                  {!c.ok && <span className="block text-[12px] text-fg-3" aria-hidden>{c.detail}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <label htmlFor="story-job" className="text-[13px] font-semibold text-fg">For a job (optional)</label>
          <select
            id="story-job"
            value={draft.application_id ?? ""}
            onChange={(e) => patch({ application_id: e.target.value || null })}
            className={cn(inputCls, "mt-2")}
          >
            <option value="">Any job</option>
            {jobs.map((j) => <option key={j.id} value={j.id}>{j.label}</option>)}
          </select>
        </div>
      </div>
    </section>
  );
}

function DraftsDialog({
  open,
  onOpenChange,
  drafts,
  source,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  drafts: StoryInput[];
  source: string | null;
  onAdd: (picked: StoryInput[]) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[560px]">
        {/* Content mounts on open, so every opening starts with all drafts ticked. */}
        <DraftPicker drafts={drafts} source={source} onAdd={onAdd} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function DraftPicker({
  drafts,
  source,
  onAdd,
  onCancel,
}: {
  drafts: StoryInput[];
  source: string | null;
  onAdd: (picked: StoryInput[]) => void;
  onCancel: () => void;
}) {
  const [picked, setPicked] = useState<number[]>(() => drafts.map((_, i) => i));
  return (
    <>
        <div className="border-b border-line px-5 pb-4 pt-5">
          <DialogTitle className="text-lg">Draft stories from your résumé</DialogTitle>
          <DialogDescription className="mt-1 text-fg-3">
            Each line from {source ? `“${source}”` : "your résumé"} that shows a result becomes a draft. Your words become the action; everything else is a [prompt] for you to fill in.
          </DialogDescription>
        </div>
        <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto px-5 py-4">
          {drafts.map((d, i) => {
            const on = picked.includes(i);
            return (
              <li key={i}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => setPicked((p) => (on ? p.filter((x) => x !== i) : [...p, i]))}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-[13.5px] transition-colors outline-none focus-visible:ring-4 focus-visible:ring-brand/20",
                    on ? "border-fg bg-paper" : "border-line hover:bg-paper",
                  )}
                >
                  <span className={cn("mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border", on ? "border-fg bg-fg text-white" : "border-line-2")}>
                    {on && <Check className="size-3" aria-hidden />}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-medium"><FileText className="size-3.5 text-fg-3" aria-hidden />{d.title}</span>
                    {d.competencies.length > 0 && <span className="mt-0.5 block text-[12px] text-fg-3">{d.competencies.map(label).join(" · ")}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center justify-end gap-2 border-t border-line bg-paper px-5 py-3.5">
          <MiniButton onClick={onCancel}>Cancel</MiniButton>
          <MiniButton tone="solid" className="h-9 px-4" disabled={!picked.length} onClick={() => onAdd(picked.map((i) => drafts[i]))}>
            Add {picked.length || ""} {picked.length === 1 ? "draft" : "drafts"}
          </MiniButton>
        </div>
    </>
  );
}
