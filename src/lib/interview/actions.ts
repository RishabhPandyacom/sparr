"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { getAiProvider } from "@/lib/ai";
import type { AiMessage } from "@/lib/ai/types";
import {
  buildNextQuestionPrompt,
  buildFeedbackPrompt,
  buildMcqPrompt,
  buildCodeReviewPrompt,
  type McqQuestion,
} from "@/lib/ai/prompts/interview";
import { LANGUAGES, pickProblem, problemFromPrompt, starterFor, type Language } from "@/lib/coding/problems";
import { reviewSubmission, type Outcome } from "@/lib/coding/grade";
import { analyzeAnswer } from "./answer";
import { CHAT_TURNS, chatReport, identifyQuestion } from "./interviewer";
import { createNotification } from "@/lib/notifications/service";

const MCQ_COUNT = 5;

/** Consumes one interview credit for the user's current period (best-effort). */
async function consumeCredit(userId: string) {
  const supabase = await createClient();
  const { data: usage } = await supabase
    .from("usage_credits")
    .select("id, interviews_used")
    .eq("user_id", userId)
    .order("period_start", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (usage) {
    await supabase
      .from("usage_credits")
      .update({ interviews_used: usage.interviews_used + 1 })
      .eq("id", usage.id);
  }
}

/** Creates an interview session, seeds its first question(s), and opens the room. */
export async function startInterview(formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();

  const mode = String(formData.get("mode") ?? "chat") as "chat" | "mcq" | "coding";
  const topic = String(formData.get("topic") ?? "").trim() || null;
  const difficulty = String(formData.get("difficulty") ?? "medium").trim();

  // Usage-credit gate: block when out of interview credits (unless unlimited).
  const { data: usage } = await supabase
    .from("usage_credits")
    .select("interviews_used, interviews_limit")
    .eq("user_id", user.id)
    .order("period_start", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (
    usage &&
    usage.interviews_limit !== -1 &&
    usage.interviews_used >= usage.interviews_limit
  ) {
    redirect("/dashboard/billing?upgrade=1");
  }

  const { data: session, error } = await supabase
    .from("interview_sessions")
    .insert({
      user_id: user.id,
      mode,
      status: "in_progress",
      topic,
      difficulty,
      started_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error || !session) throw new Error(error?.message ?? "Could not start interview");
  const sessionId = session.id;
  const ai = getAiProvider();

  if (mode === "mcq") {
    const { questions } = await ai.generateStructured<{ questions: McqQuestion[] }>(
      buildMcqPrompt({ topic: topic ?? undefined, difficulty, seed: sessionId }, MCQ_COUNT),
    );
    await supabase.from("interview_questions").insert(
      questions.map((q, i) => ({
        session_id: sessionId,
        sequence_number: i,
        question_type: "mcq",
        prompt: q.prompt,
        options: q.options,
        correct_option_key: q.correct_option_key,
        ai_generated: true,
      })),
    );
    await supabase
      .from("interview_sessions")
      .update({ max_score: questions.length })
      .eq("id", sessionId);
  } else if (mode === "coding") {
    const problem = pickProblem({ topic, difficulty, seed: sessionId });
    await supabase.from("interview_questions").insert({
      session_id: sessionId,
      sequence_number: 0,
      question_type: "coding",
      prompt: `${problem.title}\n\n${problem.prompt}`,
      starter_code: starterFor(problem, "javascript"),
      language: "javascript",
      ai_generated: false,
    });
    await supabase
      .from("interview_sessions")
      .update({ max_score: 10 })
      .eq("id", sessionId);
  } else {
    // chat: generate the first question
    const first = await ai.generateText(
      buildNextQuestionPrompt({ topic: topic ?? undefined, difficulty, seed: sessionId }, []),
    );
    await supabase.from("interview_questions").insert({
      session_id: sessionId,
      sequence_number: 0,
      question_type: "chat",
      prompt: first.content,
      ai_generated: true,
    });
    await supabase
      .from("interview_sessions")
      .update({ max_score: 100 })
      .eq("id", sessionId);
  }

  await consumeCredit(user.id);
  revalidatePath("/dashboard/interviews");
  redirect(`/dashboard/interviews/${sessionId}/${mode}`);
}

/** Chat: records an answer, returns the next AI question (or signals the end). */
export async function answerChat(
  sessionId: string,
  questionId: string,
  answer: string,
): Promise<{
  done: boolean;
  nextPrompt?: string;
  nextQuestionId?: string;
  error?: string;
}> {
  const user = await requireUser();
  const supabase = await createClient();

  // Ownership check.
  const { data: session } = await supabase
    .from("interview_sessions")
    .select("id, topic, difficulty")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .single();
  if (!session) return { done: false, error: "Session not found" };

  // Score the answer on its own now; the final report re-scores it with any
  // follow-up answers folded in.
  const { data: asked } = await supabase
    .from("interview_questions")
    .select("prompt")
    .eq("id", questionId)
    .eq("session_id", sessionId)
    .maybeSingle();
  if (!asked) return { done: false, error: "Question not found" };
  const bankQuestion = identifyQuestion(asked.prompt);
  const report = bankQuestion ? analyzeAnswer(answer, { question: bankQuestion }) : null;

  await supabase.from("interview_answers").insert({
    question_id: questionId,
    session_id: sessionId,
    answer_text: answer,
    score: report?.score ?? null,
    ai_feedback: report?.focus ?? null,
  });

  const { data: questions } = await supabase
    .from("interview_questions")
    .select("id, sequence_number, prompt")
    .eq("session_id", sessionId)
    .order("sequence_number");
  const askedCount = questions?.length ?? 0;

  if (askedCount >= CHAT_TURNS) {
    return { done: true };
  }

  // Build transcript for the follow-up.
  const { data: answers } = await supabase
    .from("interview_answers")
    .select("question_id, answer_text")
    .eq("session_id", sessionId);
  const answerByQ = new Map((answers ?? []).map((a) => [a.question_id, a.answer_text]));
  const transcript: AiMessage[] = [];
  for (const q of questions ?? []) {
    transcript.push({ role: "assistant", content: q.prompt });
    const a = answerByQ.get(q.id);
    if (a) transcript.push({ role: "user", content: a });
  }

  const ai = getAiProvider();
  const next = await ai.generateText(
    buildNextQuestionPrompt(
      { topic: session.topic ?? undefined, difficulty: session.difficulty ?? undefined, seed: sessionId },
      transcript,
    ),
  );
  const { data: inserted } = await supabase
    .from("interview_questions")
    .insert({
      session_id: sessionId,
      sequence_number: askedCount,
      question_type: "chat",
      prompt: next.content,
      ai_generated: true,
    })
    .select("id")
    .single();

  return {
    done: false,
    nextPrompt: next.content,
    nextQuestionId: inserted?.id,
  };
}

/** Chat: generates end-of-session feedback and completes the session. */
export async function finishChat(sessionId: string) {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: session } = await supabase
    .from("interview_sessions")
    .select("id, topic")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .single();
  if (!session) throw new Error("Session not found");

  const { data: questions } = await supabase
    .from("interview_questions")
    .select("id, prompt, sequence_number")
    .eq("session_id", sessionId)
    .order("sequence_number");
  const { data: answers } = await supabase
    .from("interview_answers")
    .select("question_id, answer_text")
    .eq("session_id", sessionId);
  const answerByQ = new Map((answers ?? []).map((a) => [a.question_id, a.answer_text]));

  const transcript: AiMessage[] = [];
  for (const q of questions ?? []) {
    transcript.push({ role: "assistant", content: q.prompt });
    const a = answerByQ.get(q.id);
    if (a) transcript.push({ role: "user", content: a });
  }

  const ai = getAiProvider();
  const feedback = await ai.generateText(
    buildFeedbackPrompt({ topic: session.topic ?? undefined }, transcript),
  );

  // The score is always the published rubric's, whichever provider wrote the words.
  const report = chatReport(
    (questions ?? []).map((q) => ({ question: q.prompt, answer: answerByQ.get(q.id) ?? null, ref: q.id })),
  );
  await Promise.all(
    report.items
      .filter((i) => i.ref && i.answer)
      .map((i) =>
        supabase
          .from("interview_answers")
          .update({ score: i.report.score, ai_feedback: i.report.focus })
          .eq("session_id", sessionId)
          .eq("question_id", i.ref!),
      ),
  );

  await supabase
    .from("interview_sessions")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
      summary_feedback: feedback.content,
      total_score: report.score,
      max_score: 100,
    })
    .eq("id", sessionId);

  await createNotification(user.id, {
    type: "interview",
    title: "Interview feedback ready",
    body: `Your practice interview scored ${report.score} out of 100.`,
    link: `/dashboard/interviews/${sessionId}/results`,
  });

  revalidatePath("/dashboard/interviews");
  redirect(`/dashboard/interviews/${sessionId}/results`);
}

/** MCQ: scores selected answers, saves them, completes the session. */
export async function submitMcq(
  sessionId: string,
  selections: Record<string, string>,
) {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: session } = await supabase
    .from("interview_sessions")
    .select("id")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .single();
  if (!session) throw new Error("Session not found");

  const { data: questions } = await supabase
    .from("interview_questions")
    .select("id, correct_option_key")
    .eq("session_id", sessionId);

  let correct = 0;
  const answerRows = (questions ?? []).map((q) => {
    const selected = selections[q.id] ?? null;
    const isCorrect = selected != null && selected === q.correct_option_key;
    if (isCorrect) correct += 1;
    return {
      question_id: q.id,
      session_id: sessionId,
      selected_option_key: selected,
      is_correct: isCorrect,
      score: isCorrect ? 1 : 0,
    };
  });
  if (answerRows.length) await supabase.from("interview_answers").insert(answerRows);

  await supabase
    .from("interview_sessions")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
      total_score: correct,
      max_score: questions?.length ?? 0,
      summary_feedback: `You scored ${correct} out of ${questions?.length ?? 0}.`,
    })
    .eq("id", sessionId);

  await createNotification(user.id, {
    type: "interview",
    title: "MCQ round scored",
    body: `You scored ${correct} / ${questions?.length ?? 0}.`,
    link: `/dashboard/interviews/${sessionId}/results`,
  });

  revalidatePath("/dashboard/interviews");
  redirect(`/dashboard/interviews/${sessionId}/results`);
}

/** Keeps only well-formed outcomes for real test indices, one per test. */
function cleanOutcomes(raw: unknown, tests: number): Outcome[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  const out: Outcome[] = [];
  for (const o of raw.slice(0, tests)) {
    if (!o || typeof o !== "object") continue;
    const { index, passed, actual, error } = o as Record<string, unknown>;
    if (typeof index !== "number" || !Number.isInteger(index) || index < 0 || index >= tests || seen.has(index)) continue;
    seen.add(index);
    let safeActual: Outcome["actual"] = null;
    try {
      const json = JSON.stringify(actual ?? null);
      safeActual = json.length <= 2000 ? JSON.parse(json) : "(too large to show)";
    } catch {
      safeActual = null;
    }
    out.push({ index, passed: passed === true, actual: safeActual, ...(typeof error === "string" ? { error: error.slice(0, 300) } : {}) });
  }
  return out;
}

/**
 * Coding: grades a submission and completes the session.
 *
 * The tests run in the person's own browser (src/lib/coding/runner.ts), so the
 * outcomes are self-reported. That's acceptable for practice, which only
 * affects the person's own score; never use it to rank people against each other.
 */
export async function submitCode(
  sessionId: string,
  questionId: string,
  code: string,
  language: string,
  outcomes: unknown,
) {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: question } = await supabase
    .from("interview_questions")
    .select("id, prompt, starter_code, session_id, interview_sessions!inner(user_id)")
    .eq("id", questionId)
    .eq("session_id", sessionId)
    .single();
  const owner = (question?.interview_sessions as { user_id?: string } | null)?.user_id;
  if (!question || owner !== user.id) throw new Error("Question not found");

  const lang: Language = LANGUAGES.some((l) => l.id === language) ? (language as Language) : "javascript";
  const body = code.slice(0, 20000);
  const problem = problemFromPrompt(question.prompt, question.starter_code);
  const results = problem ? cleanOutcomes(outcomes, problem.tests.length) : [];

  const ai = getAiProvider();
  const words = await ai.generateStructured<{ ai_review: string; ai_score: number; ai_strengths: string[]; ai_issues: string[] }>(
    buildCodeReviewPrompt({ language: lang, problem: question.prompt, code: body, problemId: problem?.id, results: JSON.stringify(results) }),
  );
  // The score always comes from the tests and the published rubric.
  const graded = problem ? reviewSubmission(problem, body, lang, results) : null;
  const score = graded?.score ?? 0;

  await supabase.from("coding_submissions").insert({
    question_id: questionId,
    session_id: sessionId,
    code: body,
    language: lang,
    ai_review: words.ai_review,
    ai_score: score,
    ai_strengths: words.ai_strengths,
    ai_issues: words.ai_issues,
  });

  await supabase
    .from("interview_sessions")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
      total_score: score,
      max_score: 10,
      summary_feedback: words.ai_review,
    })
    .eq("id", sessionId);

  await createNotification(user.id, {
    type: "interview",
    title: "Coding round scored",
    body: graded ? `${graded.passed} of ${graded.total} tests passed · ${score} / 10.` : `Scored ${score} / 10.`,
    link: `/dashboard/interviews/${sessionId}/results`,
  });

  revalidatePath("/dashboard/interviews");
  redirect(`/dashboard/interviews/${sessionId}/results`);
}
