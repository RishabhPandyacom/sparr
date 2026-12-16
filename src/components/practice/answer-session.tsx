"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CornerDownRight, Keyboard, Mic, RotateCcw, Square, X } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api/client";
import type { PracticeAttempt } from "@/lib/api/types";
import type { Question } from "@/lib/interview/bank";
import { analyzeAnswer, type AnswerReport } from "@/lib/interview/answer";
import { attemptMetrics, followUp } from "@/lib/interview/practice";
import { MiniButton } from "@/components/jobs/kit";
import { cn } from "@/lib/utils";
import { useRecorder, type Delivery } from "./use-recorder";

type Mode = "typed" | "spoken";
const MIN_WORDS = 15;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export function AnswerSession({
  question,
  storyId,
  jobId,
  onSaved,
  onFollowUp,
  onRetry,
}: {
  question: Question;
  storyId: string | null;
  jobId: string | null;
  onSaved: (row: PracticeAttempt) => void;
  onFollowUp: (q: Question) => void;
  onRetry: () => void;
}) {
  const [mode, setMode] = useState<Mode>("typed");
  const [text, setText] = useState("");
  const [typedStart, setTypedStart] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [transcribe, setTranscribe] = useState(false);
  const [spoken, setSpoken] = useState<string | null>(null);
  const [report, setReport] = useState<AnswerReport | null>(null);
  const [saved, setSaved] = useState<"no" | "saving" | "yes">("no");
  const rec = useRecorder();

  useEffect(() => {
    if (typedStart == null || report) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [typedStart, report]);

  // When a transcript arrives, it becomes the editable answer.
  const answerText = mode === "spoken" ? (spoken ?? rec.transcript) : text;
  const words = wordCount(answerText);

  async function submit() {
    const body = answerText.trim();
    if (wordCount(body) < MIN_WORDS) return;
    const delivery: Delivery | null = mode === "spoken" ? rec.delivery : null;
    const r = analyzeAnswer(body, { question, durationSec: delivery?.durationSec ?? null });
    setReport(r);
    setSaved("saving");
    try {
      const row = await api<PracticeAttempt>("/api/practice-attempts", {
        method: "POST",
        json: {
          question_id: question.id,
          question_text: question.text.slice(0, 400),
          competency: question.competency ?? null,
          mode,
          answer_text: body.slice(0, 8000),
          duration_seconds: delivery ? Math.min(1800, delivery.durationSec) : null,
          score: r.score,
          metrics: attemptMetrics(r, delivery),
          story_id: storyId,
          application_id: jobId,
        },
      });
      onSaved(row);
      setSaved("yes");
    } catch (e) {
      setSaved("no");
      toast.error("Feedback is below, but the attempt wasn't saved", { description: e instanceof ApiError ? e.message : undefined });
    }
  }

  const elapsedTyped = typedStart ? Math.max(0, Math.floor((now - typedStart) / 1000)) : 0;
  const recording = rec.state === "recording" || rec.state === "requesting";

  return (
    <>
      <section aria-labelledby="answer-h" className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="answer-h" className="text-[15px] font-semibold">Your answer</h2>
          <div role="radiogroup" aria-label="Answer by" className="ml-auto inline-flex rounded-full bg-paper-2 p-1">
            {([
              ["typed", "Type", Keyboard],
              ["spoken", "Speak", Mic],
            ] as const).map(([m, l, Icon]) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                disabled={!!report || recording}
                onClick={() => setMode(m)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20 disabled:opacity-60 [&_svg]:size-3.5",
                  mode === m ? "bg-white text-fg shadow-[0_1px_2px_rgb(23_21_18/0.08)]" : "text-fg-2 hover:text-fg",
                )}
              >
                <Icon aria-hidden /> {l}
              </button>
            ))}
          </div>
        </div>

        {mode === "typed" ? (
          <div className="mt-4">
            <label htmlFor="answer-text" className="sr-only">Type your answer</label>
            <textarea
              id="answer-text"
              value={text}
              readOnly={!!report}
              onChange={(e) => {
                if (typedStart == null) {
                  setTypedStart(Date.now());
                  setNow(Date.now());
                }
                setText(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  void submit();
                }
              }}
              rows={9}
              placeholder={question.kind === "role" ? "Answer as you would out loud: your approach, why, and one example from something you've done." : "Situation, task, what you did, and the result. Say “I”, and use real numbers."}
              className="w-full resize-y rounded-xl border border-line-2 bg-white px-4 py-3 text-[15px] leading-[1.65] outline-none placeholder:text-fg-3 read-only:bg-paper/50 focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15"
            />
            <div className="mt-2 flex flex-wrap items-center gap-3 text-[12px] text-fg-3 tabular-nums">
              <span>{words} words</span>
              {typedStart != null && <span>{clock(elapsedTyped)} writing</span>}
              <span className="hidden sm:inline">⌘↵ for feedback</span>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid gap-3">
            {rec.state === "unsupported" && <Notice>This browser can&apos;t record audio. Type your answer instead.</Notice>}
            {rec.state === "denied" && <Notice>Microphone access was blocked. Allow it in the browser&apos;s site settings, or type your answer.</Notice>}

            {rec.state !== "done" && (
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-paper/60 p-4">
                <button
                  type="button"
                  onClick={() => (recording ? rec.stop() : rec.start({ transcribe }))}
                  disabled={rec.state === "requesting" || rec.state === "unsupported"}
                  aria-label={recording ? "Stop recording" : "Start recording"}
                  className={cn(
                    "flex size-14 shrink-0 items-center justify-center rounded-full text-white outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/30 disabled:opacity-50",
                    recording ? "bg-[#b4233c] hover:bg-[#9c1d33]" : "bg-fg hover:bg-black",
                  )}
                >
                  {recording ? <Square className="size-5 fill-current" /> : <Mic className="size-6" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium">
                    {rec.state === "recording" ? "Recording…" : rec.state === "requesting" ? "Waiting for the microphone…" : "Answer out loud"}
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
                      <div className="h-full rounded-full bg-brand transition-[width] duration-75" style={{ width: `${Math.round(rec.level * 100)}%` }} />
                    </div>
                    <span className="text-[13px] text-fg-2 tabular-nums" aria-live="off">{clock(rec.elapsed)}</span>
                  </div>
                </div>
              </div>
            )}

            {rec.canTranscribe && rec.state !== "done" && (
              <label className="flex items-start gap-2.5 text-[13px] text-fg-2">
                <input
                  type="checkbox"
                  checked={transcribe}
                  disabled={recording}
                  onChange={(e) => setTranscribe(e.target.checked)}
                  className="mt-0.5 size-4 accent-[#171512]"
                />
                <span>
                  Write down what I say as I speak.{" "}
                  <span className="text-fg-3">
                    This uses your browser&apos;s own speech service, which may send the audio to the browser&apos;s maker (Google, in Chrome). Leave it off to keep everything on this device and type a summary instead.
                  </span>
                </span>
              </label>
            )}

            {recording && transcribe && (rec.transcript || rec.interim) && (
              <p className="rounded-xl bg-paper px-4 py-3 text-[14px] leading-relaxed text-fg-2" aria-live="polite">
                {rec.transcript}
                <span className="text-fg-3">{rec.interim}</span>
              </p>
            )}
            {rec.transcribeError && <Notice>{rec.transcribeError}</Notice>}

            {rec.state === "done" && (
              <>
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-paper/60 p-3">
                  {rec.audioUrl && (
                    // A practice recording of the person's own voice: there is nothing to caption.
                    <audio controls src={rec.audioUrl} className="h-9 min-w-0 flex-1" />
                  )}
                  {!report && (
                    <MiniButton onClick={() => { rec.reset(); setSpoken(null); }}>
                      <RotateCcw /> Record again
                    </MiniButton>
                  )}
                </div>
                {rec.delivery && <DeliveryStats d={rec.delivery} />}
                <div>
                  <label htmlFor="answer-transcript" className="text-[13px] font-semibold">
                    {rec.transcript ? "What you said (edit anything it misheard)" : "What you said"}
                  </label>
                  {!rec.transcript && (
                    <p className="mt-0.5 text-[12.5px] text-fg-3">
                      Type the gist of your answer to have the content scored. Your pace and pauses were measured from the recording.
                    </p>
                  )}
                  <textarea
                    id="answer-transcript"
                    value={answerText}
                    readOnly={!!report}
                    onChange={(e) => setSpoken(e.target.value)}
                    rows={7}
                    className="mt-1.5 w-full resize-y rounded-xl border border-line-2 bg-white px-4 py-3 text-[15px] leading-[1.65] outline-none read-only:bg-paper/50 focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15"
                  />
                  <p className="mt-1 text-[12px] text-fg-3 tabular-nums">{words} words</p>
                </div>
              </>
            )}
          </div>
        )}

        {!report && (mode === "typed" || rec.state === "done") && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void submit()}
              disabled={words < MIN_WORDS}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-fg px-4 text-[13.5px] font-medium text-white outline-none hover:bg-black focus-visible:ring-4 focus-visible:ring-brand/25 disabled:opacity-40"
            >
              Get feedback
            </button>
            {words < MIN_WORDS && (
              <span className="text-[12.5px] text-fg-3">Write at least {MIN_WORDS} words to score it.</span>
            )}
          </div>
        )}
      </section>

      {report && (
        <Feedback
          report={report}
          saved={saved}
          onRetry={onRetry}
          onFollowUp={() => onFollowUp(followUp(question, report))}
        />
      )}
    </>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-butter/70 px-4 py-2.5 text-[13px] text-fg">{children}</p>;
}

function DeliveryStats({ d }: { d: Delivery }) {
  const share = d.durationSec ? Math.round((d.talkSec / d.durationSec) * 100) : 0;
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Mini label="Length" value={clock(d.durationSec)} note={d.durationSec < 45 ? "Short: aim for 1–2 min" : d.durationSec > 150 ? "Long: aim for 1–2 min" : "About right"} />
      <Mini label="Speaking" value={`${share}%`} note="of the time" />
      <Mini label="Pauses" value={String(d.pauses)} note="1.5 s or longer" />
      <Mini label="Longest pause" value={`${d.longestPauseSec}s`} note={d.longestPauseSec > 4 ? "Plan the next step" : "Fine"} />
    </dl>
  );
}

function Mini({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-xl border border-line px-3 py-2">
      <dt className="text-[11.5px] text-fg-3">{label}</dt>
      <dd className="text-[16px] font-semibold tabular-nums">{value}</dd>
      <dd className="text-[11.5px] text-fg-3">{note}</dd>
    </div>
  );
}

function Feedback({
  report,
  saved,
  onRetry,
  onFollowUp,
}: {
  report: AnswerReport;
  saved: "no" | "saving" | "yes";
  onRetry: () => void;
  onFollowUp: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  const tone = report.score >= 80 ? "#1f7a4d" : report.score >= 65 ? "#5b3df5" : report.score >= 45 ? "#9a6700" : "#b4233c";
  const C = 2 * Math.PI * 26;
  const m = report.metrics;

  return (
    <section ref={ref} tabIndex={-1} aria-labelledby="feedback-h" className="scroll-mt-24 rounded-2xl border border-line bg-white p-5 outline-none sm:p-6">
      <div className="flex flex-wrap items-start gap-5">
        <div className="relative size-16 shrink-0">
          <svg viewBox="0 0 64 64" className="size-16 -rotate-90" aria-hidden>
            <circle cx="32" cy="32" r="26" fill="none" stroke="#e8e4dc" strokeWidth="6" />
            <circle cx="32" cy="32" r="26" fill="none" stroke={tone} strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - report.score / 100)} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[18px] font-semibold tabular-nums">{report.score}</span>
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="feedback-h" className="text-[17px] font-semibold">
            {report.band}
            <span className="sr-only">, {report.score} out of 100</span>
          </h2>
          <p className="mt-1 text-[14px] leading-relaxed text-fg-2">{report.focus}</p>
          <p className="mt-1 text-[12px] text-fg-3" aria-live="polite">
            {saved === "saving" ? "Saving…" : saved === "yes" ? "Saved to your history" : ""}
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-brand/25 bg-brand-soft/60 p-4">
        <p className="text-[12px] font-medium text-fg-2">What they&apos;d likely ask next</p>
        <p className="mt-1 text-[15px] font-medium">{report.probe}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <MiniButton tone="solid" onClick={onFollowUp}>
            <CornerDownRight /> Answer the follow-up
          </MiniButton>
          <MiniButton tone="outline" onClick={onRetry}>
            <RotateCcw /> Try this question again
          </MiniButton>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <h3 className="text-[13px] font-semibold">The checklist</h3>
          <ul className="mt-2 grid gap-2">
            {report.checks.map((c) => (
              <li key={c.id} className="flex items-start gap-2.5 text-[13px]">
                <span
                  className={cn(
                    "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full",
                    c.status === "pass" ? "bg-[#1f7a4d] text-white" : c.status === "warn" ? "bg-butter text-fg" : "border border-line-2 text-fg-3",
                  )}
                  aria-hidden
                >
                  {c.status === "pass" ? <Check className="size-2.5" /> : c.status === "fail" ? <X className="size-2.5" /> : <span className="text-[10px] font-bold">!</span>}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="font-medium text-fg">{c.label}</span>
                  <span className="text-fg-3 tabular-nums"> · {c.points}/{c.max}</span>
                  <span className="block text-fg-2">{c.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid content-start gap-3">
          <div>
            <h3 className="text-[13px] font-semibold">Structure</h3>
            <ul className="mt-2 grid grid-cols-4 gap-1" aria-label="STAR parts found">
              {(["situation", "task", "action", "result"] as const).map((k) => (
                <li
                  key={k}
                  title={k}
                  className={cn("rounded-md py-1 text-center text-[12px] font-semibold", report.star[k] ? "bg-mint text-fg" : "bg-paper-2 text-fg-3")}
                >
                  {k[0].toUpperCase()}
                  <span className="sr-only"> {k}: {report.star[k] ? "found" : "missing"}</span>
                </li>
              ))}
            </ul>
          </div>
          <dl className="grid grid-cols-2 gap-2 text-[12px]">
            <div className="rounded-lg bg-paper px-2.5 py-1.5"><dt className="text-fg-3">Words</dt><dd className="font-semibold tabular-nums">{m.words}</dd></div>
            <div className="rounded-lg bg-paper px-2.5 py-1.5"><dt className="text-fg-3">Numbers</dt><dd className="font-semibold tabular-nums">{m.numbers}</dd></div>
            <div className="rounded-lg bg-paper px-2.5 py-1.5"><dt className="text-fg-3">“I” vs “we”</dt><dd className="font-semibold tabular-nums">{m.iCount} : {m.weCount}</dd></div>
            <div className="rounded-lg bg-paper px-2.5 py-1.5"><dt className="text-fg-3">Fillers</dt><dd className="font-semibold tabular-nums">{m.fillerCount + m.hedgeCount}</dd></div>
            {m.wpm != null && (
              <div className="col-span-2 rounded-lg bg-paper px-2.5 py-1.5"><dt className="text-fg-3">Pace</dt><dd className="font-semibold tabular-nums">{m.wpm} words a minute</dd></div>
            )}
          </dl>
          <p className="text-[11.5px] leading-relaxed text-fg-3">
            Scored by rules that look for the shape of a strong answer. They can&apos;t judge whether it&apos;s true or impressive; that part is yours.
          </p>
        </div>
      </div>
    </section>
  );
}
