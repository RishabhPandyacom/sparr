"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronDown, Flame, History, Shuffle, Target, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import type { PracticeAttempt, StoryRow } from "@/lib/api/types";
import { COMPETENCIES, type CompetencyId, type Question } from "@/lib/interview/bank";
import { baseId, isFollowUp, practiceSummary, progressFor, questionsFor } from "@/lib/interview/practice";
import { storiesFor } from "@/lib/interview/stories";
import { Hint, MiniButton, Panel, inputCls } from "@/components/jobs/kit";
import { cn } from "@/lib/utils";
import { AnswerSession } from "./answer-session";

export type Source = { kind: "competency"; id: CompetencyId } | { kind: "role"; family: string } | { kind: "job"; id: string };
export type JobQuestions = { id: string; label: string; family: string; questions: Question[] };

const BEHAVIOURAL_COMPETENCIES = COMPETENCIES;

export function PracticeRoom({
  stories,
  attempts: initialAttempts,
  jobs,
  families,
  defaultFamily,
  initialSource,
  initialQuestion,
  initialStoryId,
}: {
  stories: StoryRow[];
  attempts: PracticeAttempt[];
  jobs: JobQuestions[];
  families: { id: string; label: string }[];
  defaultFamily: string;
  initialSource: Source;
  initialQuestion: Question;
  initialStoryId: string | null;
}) {
  const [source, setSource] = useState<Source>(initialSource);
  const [question, setQuestion] = useState<Question>(initialQuestion);
  const [round, setRound] = useState(0);
  const [attempts, setAttempts] = useState(initialAttempts);
  const [storyId, setStoryId] = useState<string | null>(
    initialStoryId ?? (initialQuestion.competency ? storiesFor(stories, initialQuestion.competency)[0]?.id ?? null : null),
  );
  const summary = useMemo(() => practiceSummary(attempts), [attempts]);

  const pool = useMemo(() => {
    if (source.kind === "job") return jobs.find((j) => j.id === source.id)?.questions ?? [];
    if (source.kind === "role") return questionsFor({ kind: "role", family: source.family });
    return questionsFor({ kind: "competency", id: source.id });
  }, [source, jobs]);

  const best = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of attempts) m.set(a.question_id, Math.max(m.get(a.question_id) ?? 0, a.score));
    return m;
  }, [attempts]);

  function pick(q: Question) {
    setQuestion(q);
    setRound((r) => r + 1);
    if (q.competency) {
      const match = storiesFor(stories, q.competency)[0];
      setStoryId(match?.id ?? null);
    }
  }

  function shuffle() {
    const others = pool.filter((q) => q.id !== question.id);
    if (others.length) pick(others[Math.floor(Math.random() * others.length)]);
  }

  function changeSource(next: Source) {
    setSource(next);
    const list =
      next.kind === "job" ? (jobs.find((j) => j.id === next.id)?.questions ?? [])
        : next.kind === "role" ? questionsFor({ kind: "role", family: next.family })
        : questionsFor({ kind: "competency", id: next.id });
    const fresh = list.find((q) => !best.has(q.id)) ?? list[0];
    if (fresh) pick(fresh);
  }

  async function removeAttempt(id: string) {
    const before = attempts;
    setAttempts((list) => list.filter((a) => a.id !== id));
    try {
      await api(`/api/practice-attempts/${id}`, { method: "DELETE" });
    } catch {
      setAttempts(before);
      toast.error("Couldn't delete that attempt");
    }
  }

  const story = stories.find((s) => s.id === storyId) ?? null;
  const progress = progressFor(attempts, question.id);
  const history = attempts.filter((a) => baseId(a.question_id) === baseId(question.id));
  const jobId = source.kind === "job" ? source.id : null;

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Your practice">
        <Stat label="Answers" value={summary.total} />
        <Stat label="This week" value={summary.thisWeek} />
        <Stat label="Recent average" value={summary.average == null ? "–" : `${summary.average}`} />
        <Stat label="Day streak" value={summary.streak} icon={summary.streak > 1 ? <Flame className="size-3.5 text-[#b45309]" aria-hidden /> : null} />
      </dl>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="min-w-0" aria-label="Choose a question">
          <div className="rounded-2xl border border-line bg-white p-4">
            <div role="tablist" aria-label="Question source" className="grid grid-cols-3 gap-1 rounded-full bg-paper-2 p-1">
              {(["competency", "role", "job"] as const).map((k) => (
                <button
                  key={k}
                  role="tab"
                  type="button"
                  aria-selected={source.kind === k}
                  disabled={k === "job" && jobs.length === 0}
                  onClick={() =>
                    changeSource(
                      k === "competency" ? { kind: "competency", id: question.competency ?? "teamwork" }
                        : k === "role" ? { kind: "role", family: question.family ?? defaultFamily }
                        : { kind: "job", id: jobs[0].id },
                    )
                  }
                  className={cn(
                    "h-7 rounded-full text-[12.5px] font-medium outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20 disabled:opacity-40",
                    source.kind === k ? "bg-white text-fg shadow-[0_1px_2px_rgb(23_21_18/0.08)]" : "text-fg-2 hover:text-fg",
                  )}
                >
                  {k === "competency" ? "Behavioural" : k === "role" ? "Role" : "A job"}
                </button>
              ))}
            </div>

            <div className="mt-3">
              {source.kind === "competency" && (
                <ul className="flex flex-wrap gap-1.5" aria-label="Competency">
                  {BEHAVIOURAL_COMPETENCIES.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        aria-pressed={source.id === c.id}
                        onClick={() => changeSource({ kind: "competency", id: c.id })}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-[12px] outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20",
                          source.id === c.id ? "border-fg bg-fg text-white" : "border-line-2 bg-white text-fg-2 hover:bg-paper",
                        )}
                      >
                        {c.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {source.kind === "role" && (
                <label className="grid gap-1 text-[12px] font-medium text-fg-2">
                  Role family
                  <select className={inputCls} value={source.family} onChange={(e) => changeSource({ kind: "role", family: e.target.value })}>
                    {families.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                  </select>
                </label>
              )}
              {source.kind === "job" && (
                <label className="grid gap-1 text-[12px] font-medium text-fg-2">
                  Job
                  <select className={inputCls} value={source.id} onChange={(e) => changeSource({ kind: "job", id: e.target.value })}>
                    {jobs.map((j) => <option key={j.id} value={j.id}>{j.label}</option>)}
                  </select>
                </label>
              )}
            </div>

            <ul className="mt-4 grid grid-cols-1 gap-1" aria-label="Questions">
              {pool.map((q) => {
                const b = best.get(q.id);
                const on = baseId(question.id) === q.id;
                return (
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => pick(q)}
                      aria-current={on ? "true" : undefined}
                      className={cn(
                        "flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] leading-snug outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20",
                        on ? "bg-paper-2 text-fg" : "text-fg-2 hover:bg-paper",
                      )}
                    >
                      <span className="min-w-0 flex-1">{q.text}</span>
                      {b != null && (
                        <span className={cn("shrink-0 rounded-full px-1.5 text-[11px] tabular-nums", b >= 80 ? "bg-mint text-fg" : "bg-paper-2 text-fg-3")}>
                          {b}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
              {pool.length === 0 && <Hint>No questions here yet.</Hint>}
            </ul>
          </div>
        </aside>

        <div className="grid min-w-0 grid-cols-1 content-start gap-5">
          <section aria-labelledby="question-h" className="rounded-2xl border border-line bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-fg-3">
              <span className="rounded-full bg-paper-2 px-2 py-0.5 font-medium text-fg-2">
                {isFollowUp(question.id) ? "Follow-up" : question.kind === "role" ? "Role question" : question.kind === "motivation" ? "Motivation" : "Behavioural"}
              </span>
              {question.competency && <span>{COMPETENCIES.find((c) => c.id === question.competency)?.label}</span>}
              {progress.count > 0 && (
                <span className="tabular-nums">
                  · Best {progress.best}
                  {progress.delta != null && progress.delta !== 0 && ` · ${progress.delta > 0 ? "+" : ""}${progress.delta} since first try`}
                </span>
              )}
              <MiniButton className="ml-auto" onClick={shuffle} disabled={pool.length < 2}>
                <Shuffle /> Another question
              </MiniButton>
            </div>
            <h2 id="question-h" className="mt-3 text-[22px] leading-snug font-semibold tracking-[-0.02em] text-balance sm:text-[24px]">
              {question.text}
            </h2>
            {question.listenFor.length > 0 && (
              <details className="group mt-3">
                <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-[13px] text-fg-2 hover:text-fg [&::-webkit-details-marker]:hidden">
                  <Target className="size-3.5" aria-hidden /> What they listen for
                  <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {question.listenFor.map((l) => <li key={l} className="rounded-full bg-sky px-2.5 py-1 text-[12px] text-fg">{l}</li>)}
                </ul>
              </details>
            )}

            {question.kind !== "role" && (
              <div className="mt-4 rounded-xl border border-line bg-paper/60 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <BookOpen className="size-3.5 text-fg-3" aria-hidden />
                  <label htmlFor="practice-story" className="text-[12.5px] font-medium text-fg-2">Your notes</label>
                  <select
                    id="practice-story"
                    value={storyId ?? ""}
                    onChange={(e) => setStoryId(e.target.value || null)}
                    className="h-7 min-w-0 flex-1 rounded-md border border-line-2 bg-white px-2 text-[12.5px] outline-none focus-visible:border-brand sm:max-w-xs"
                  >
                    <option value="">No story</option>
                    {stories.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>
                  {stories.length === 0 && (
                    <Link href="/dashboard/stories?new=1" className="text-[12.5px] text-brand hover:underline">Write a story first</Link>
                  )}
                </div>
                {story && (
                  <dl className="mt-2 grid gap-1.5 text-[13px] leading-relaxed text-fg-2">
                    {(["situation", "task", "action", "result"] as const).map((k) =>
                      story[k] ? (
                        <div key={k} className="grid grid-cols-[72px_minmax(0,1fr)] gap-2">
                          <dt className="font-medium text-fg capitalize">{k}</dt>
                          <dd>{story[k]}</dd>
                        </div>
                      ) : null,
                    )}
                  </dl>
                )}
              </div>
            )}
          </section>

          <AnswerSession
            key={`${question.id}:${round}`}
            question={question}
            storyId={storyId}
            jobId={jobId}
            onSaved={(row) => setAttempts((list) => [row, ...list])}
            onFollowUp={(q) => {
              setQuestion(q);
              setRound((r) => r + 1);
            }}
            onRetry={() => setRound((r) => r + 1)}
          />

          <Panel id="practice-history" title="Your answers to this question" icon={History}>
            {history.length === 0 ? (
              <Hint>Nothing yet. Your scores appear here so you can see them climb.</Hint>
            ) : (
              <ul className="grid grid-cols-1 gap-2">
                {history.slice(0, 12).map((a) => (
                  <li key={a.id} className="rounded-xl border border-line px-3 py-2">
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-3 text-[13px] [&::-webkit-details-marker]:hidden">
                        <span className={cn("w-9 shrink-0 rounded-full text-center text-[12px] font-semibold tabular-nums", a.score >= 80 ? "bg-mint" : a.score >= 50 ? "bg-butter" : "bg-peach")}>
                          {a.score}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-fg-2">
                          {isFollowUp(a.question_id) ? "Follow-up · " : ""}
                          {a.answer_text || "(no text)"}
                        </span>
                        <span className="shrink-0 text-[12px] text-fg-3">{a.mode === "spoken" ? "Spoken" : "Typed"} · {new Date(a.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>
                        <ChevronDown className="size-3.5 shrink-0 text-fg-3 transition-transform group-open:rotate-180" aria-hidden />
                      </summary>
                      <p className="mt-2 text-[13px] leading-relaxed whitespace-pre-wrap text-fg-2">{a.answer_text}</p>
                      <MiniButton className="mt-2" onClick={() => removeAttempt(a.id)}>
                        <Trash2 /> Delete
                      </MiniButton>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: number | string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-white px-4 py-3">
      <dt className="text-[12px] text-fg-3">{label}</dt>
      <dd className="mt-0.5 flex items-center gap-1.5 text-[20px] font-semibold tracking-[-0.02em] tabular-nums">
        {value}
        {icon}
      </dd>
    </div>
  );
}
