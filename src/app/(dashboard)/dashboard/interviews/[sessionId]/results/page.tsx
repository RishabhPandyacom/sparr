import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, AudioLines, Check, ChevronDown, RotateCcw, X } from "lucide-react";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { explainFor } from "@/lib/interview/mcq";
import { identifyQuestion } from "@/lib/interview/interviewer";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Interview results" };

type Option = { key: string; text: string };

export default async function InterviewResultsPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const user = await requireUser();
  const supabase = await createClient();

  const { data: session } = await supabase
    .from("interview_sessions")
    .select("id, mode, topic, total_score, max_score, summary_feedback, status")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .single();
  if (!session) notFound();

  const [{ data: questions }, { data: answers }, { data: submission }] = await Promise.all([
    supabase
      .from("interview_questions")
      .select("id, prompt, options, correct_option_key, sequence_number")
      .eq("session_id", sessionId)
      .order("sequence_number"),
    supabase.from("interview_answers").select("question_id, answer_text, selected_option_key, is_correct, score, ai_feedback").eq("session_id", sessionId),
    session.mode === "coding"
      ? supabase.from("coding_submissions").select("code, language, ai_strengths, ai_issues").eq("session_id", sessionId).limit(1).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const answerByQ = new Map((answers ?? []).map((a) => [a.question_id, a]));

  const total = Number(session.total_score ?? 0);
  const max = Number(session.max_score ?? 0);
  const pct = max > 0 ? Math.round((total / max) * 100) : 0;
  const tone = pct >= 80 ? "#1f7a4d" : pct >= 65 ? "#5b3df5" : pct >= 45 ? "#9a6700" : "#b4233c";
  const C = 2 * Math.PI * 40;
  const modeLabel = session.mode === "mcq" ? "Multiple choice" : session.mode === "coding" ? "Coding" : "Interview";
  const scoreLine =
    session.mode === "mcq" ? `${total} of ${max} correct` : session.mode === "coding" ? `${total} / ${max}` : max === 100 ? `${total} out of 100` : `${total} / ${max}`;
  const strengths = (submission?.ai_strengths as string[] | null) ?? [];
  const issues = (submission?.ai_issues as string[] | null) ?? [];

  return (
    <div className="mx-auto grid max-w-3xl grid-cols-1 gap-5">
      <Link href="/dashboard/interviews" className="inline-flex w-fit items-center gap-1 text-[13px] text-fg-2 hover:text-fg">
        <ArrowLeft className="size-3.5" /> All interviews
      </Link>

      <section className="flex flex-col items-center gap-5 rounded-2xl border border-line bg-white p-6 text-center sm:flex-row sm:text-left">
        <div className="relative size-24 shrink-0">
          <svg viewBox="0 0 96 96" className="size-24 -rotate-90" aria-hidden>
            <circle cx="48" cy="48" r="40" fill="none" stroke="#e8e4dc" strokeWidth="8" />
            <circle cx="48" cy="48" r="40" fill="none" stroke={tone} strokeWidth="8" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[22px] font-semibold tabular-nums">{pct}%</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-medium text-fg-3">
            {modeLabel} round{session.topic ? ` · ${session.topic}` : ""}
          </p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.02em]">
            {session.status === "completed" ? "Practice complete" : "In progress"}
          </h1>
          <p className="mt-1 text-[14px] text-fg-2">
            Scored <span className="font-medium text-fg tabular-nums">{scoreLine}</span>
          </p>
        </div>
      </section>

      {session.summary_feedback && session.mode !== "mcq" && (
        <section aria-labelledby="fb-h" className="rounded-2xl border border-line bg-white p-6">
          <h2 id="fb-h" className="text-[15px] font-semibold">Feedback</h2>
          <FeedbackText text={session.summary_feedback} />
        </section>
      )}

      {session.mode === "chat" && (questions?.length ?? 0) > 0 && (
        <section aria-labelledby="qq-h" className="rounded-2xl border border-line bg-white p-6">
          <h2 id="qq-h" className="text-[15px] font-semibold">Question by question</h2>
          <ol className="mt-4 grid grid-cols-1 gap-3">
            {questions!.map((q, i) => {
              const a = answerByQ.get(q.id);
              const followUp = !identifyQuestion(q.prompt) && i > 0;
              const score = a?.score == null ? null : Number(a.score);
              return (
                <li key={q.id} className={cn("rounded-xl border border-line p-4", followUp && "ml-4 border-dashed sm:ml-8")}>
                  <div className="flex items-start gap-3">
                    <span className="min-w-0 flex-1 text-[14px] leading-snug font-medium">
                      {followUp && <span className="mr-1.5 rounded-full bg-paper-2 px-2 py-0.5 text-[11.5px] font-medium text-fg-2">Follow-up</span>}
                      {q.prompt}
                    </span>
                    {score != null && !followUp && <ScoreChip score={score} />}
                  </div>
                  {a?.answer_text ? (
                    <details className="group mt-2">
                      <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-[12.5px] text-fg-3 hover:text-fg [&::-webkit-details-marker]:hidden">
                        Your answer <ChevronDown className="size-3 transition-transform group-open:rotate-180" aria-hidden />
                      </summary>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed whitespace-pre-wrap text-fg-2">{a.answer_text}</p>
                    </details>
                  ) : (
                    <p className="mt-2 text-[12.5px] text-fg-3">Not answered</p>
                  )}
                  {a?.ai_feedback && !followUp && <p className="mt-2 text-[13px] text-fg">{a.ai_feedback}</p>}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {session.mode === "mcq" && (questions?.length ?? 0) > 0 && (
        <section aria-labelledby="mq-h" className="rounded-2xl border border-line bg-white p-6">
          <h2 id="mq-h" className="text-[15px] font-semibold">Answers</h2>
          <ol className="mt-4 grid grid-cols-1 gap-3">
            {questions!.map((q, i) => {
              const a = answerByQ.get(q.id);
              const opts = (q.options as Option[] | null) ?? [];
              const right = opts.find((o) => o.key === q.correct_option_key);
              const mine = opts.find((o) => o.key === a?.selected_option_key);
              const ok = !!a?.is_correct;
              const why = explainFor(q.prompt);
              return (
                <li key={q.id} className="rounded-xl border border-line p-4">
                  <div className="flex items-start gap-3">
                    <span
                      className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full", ok ? "bg-[#1f7a4d] text-white" : "bg-peach text-[#b4233c]")}
                      role="img"
                      aria-label={ok ? "Correct" : "Incorrect"}
                    >
                      {ok ? <Check className="size-3" /> : <X className="size-3" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] leading-snug font-medium">
                        {i + 1}. {q.prompt}
                      </p>
                      {!ok && (
                        <p className="mt-1.5 text-[13px] text-fg-2">
                          You chose: <span className="text-fg">{mine?.text ?? "nothing"}</span>
                        </p>
                      )}
                      <p className="mt-1 text-[13px] text-fg-2">
                        Answer: <span className="font-medium text-fg">{right?.text}</span>
                      </p>
                      {why && <p className="mt-1.5 text-[13px] leading-relaxed text-fg-3">{why}</p>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {session.mode === "coding" && (strengths.length > 0 || issues.length > 0) && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <ListPanel title="What worked" items={strengths} />
          <ListPanel title="To improve" items={issues} />
        </div>
      )}

      {submission?.code && (
        <section aria-labelledby="code-h" className="rounded-2xl border border-line bg-white p-6">
          <h2 id="code-h" className="text-[15px] font-semibold">Your submission</h2>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-[#171512] p-4 text-[12.5px] leading-relaxed text-white/90">
            <code>{submission.code}</code>
          </pre>
        </section>
      )}

      <div className="flex flex-wrap justify-center gap-2">
        <Link
          href="/dashboard/interviews/new"
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-fg px-4 text-[13.5px] font-medium text-white hover:bg-black [&_svg]:size-3.5"
        >
          <RotateCcw /> Practise again
        </Link>
        {session.mode === "chat" && (
          <Link
            href="/dashboard/practice"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-2 bg-white px-4 text-[13.5px] font-medium text-fg hover:bg-paper [&_svg]:size-3.5"
          >
            <AudioLines /> Work on one answer
          </Link>
        )}
      </div>
    </div>
  );
}

function ScoreChip({ score }: { score: number }) {
  return (
    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[12px] font-semibold tabular-nums", score >= 80 ? "bg-mint" : score >= 50 ? "bg-butter" : "bg-peach")}>
      {score}
      <span className="sr-only"> out of 100</span>
    </span>
  );
}

function ListPanel({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      <ul className="mt-2 grid gap-1.5 text-[13.5px] text-fg-2">
        {items.map((s, i) => (
          <li key={i} className="flex gap-2">
            <span aria-hidden className="text-fg-3">·</span>
            {s}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Renders feedback written as short paragraphs, headings and "- " lists. */
function FeedbackText({ text }: { text: string }) {
  const blocks = text.replace(/\*\*/g, "").split(/\n{2,}/);
  return (
    <div className="mt-3 grid gap-4 text-[14px] leading-relaxed text-fg-2">
      {blocks.map((b, i) => {
        const lines = b.split("\n").filter(Boolean);
        const items = lines.filter((l) => l.startsWith("- "));
        const head = lines.filter((l) => !l.startsWith("- "));
        if (items.length) {
          return (
            <div key={i}>
              {head.map((h) => <h3 key={h} className="text-[13px] font-semibold text-fg">{h}</h3>)}
              <ul className="mt-1.5 grid gap-1">
                {items.map((l) => (
                  <li key={l} className="flex gap-2">
                    <span aria-hidden className="text-fg-3">·</span>
                    <span>{l.slice(2)}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        }
        return <p key={i} className={cn(i === 0 && "text-[15px] font-medium text-fg")}>{b}</p>;
      })}
    </div>
  );
}
