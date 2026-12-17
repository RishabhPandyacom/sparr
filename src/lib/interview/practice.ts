/**
 * Practice-room logic: which questions to offer, the follow-up an answer
 * earns, progress on a question over time, and the compact record saved with
 * each attempt. Pure, so the room, Today and tests share it.
 */
import { ALL_QUESTIONS, BEHAVIOURAL, ROLE_QUESTIONS, getQuestion, seededShuffle, type CompetencyId, type Question } from "./bank";
import type { AnswerReport } from "./answer";

export type QuestionSource =
  | { kind: "competency"; id: CompetencyId }
  | { kind: "role"; family: string }
  | { kind: "list"; questions: Question[] }
  | { kind: "all" };

export function questionsFor(source: QuestionSource): Question[] {
  switch (source.kind) {
    case "competency":
      return BEHAVIOURAL.filter((q) => q.competency === source.id);
    case "role":
      return ROLE_QUESTIONS.filter((q) => q.family === source.family);
    case "list":
      return source.questions;
    default:
      return ALL_QUESTIONS;
  }
}

/** A question to start with: one not answered yet, else the weakest. */
export function nextQuestion(pool: Question[], attempts: Pick<Attempt, "question_id" | "score">[], seed: string): Question | null {
  if (!pool.length) return null;
  const best = new Map<string, number>();
  for (const a of attempts) best.set(a.question_id, Math.max(best.get(a.question_id) ?? 0, a.score));
  const fresh = pool.filter((q) => !best.has(q.id));
  if (fresh.length) return seededShuffle(fresh, seed)[0];
  return [...pool].sort((a, b) => (best.get(a.id) ?? 0) - (best.get(b.id) ?? 0))[0];
}

const FOLLOW = "~f";

/** The follow-up an interviewer would ask after this answer, as a question. */
export function followUp(q: Question, report: Pick<AnswerReport, "probe">): Question {
  const base = baseId(q.id);
  return {
    id: `${base}${FOLLOW}`.slice(0, 60),
    text: report.probe,
    kind: q.kind,
    competency: q.competency,
    family: q.family,
    listenFor: q.listenFor,
  };
}

export function isFollowUp(id: string): boolean {
  return id.endsWith(FOLLOW);
}

export function baseId(id: string): string {
  return id.endsWith(FOLLOW) ? id.slice(0, -FOLLOW.length) : id;
}

/** Look a question up by id, including follow-ups and posting questions. */
export function resolveQuestion(id: string, text?: string): Question | null {
  const q = getQuestion(baseId(id));
  if (q && !isFollowUp(id)) return q;
  if (q && text) return { ...q, id, text };
  return text ? { id, text, kind: "role", listenFor: [] } : null;
}

export type Attempt = {
  id: string;
  question_id: string;
  question_text: string;
  score: number;
  mode: "typed" | "spoken";
  created_at: string;
};

export type Progress = { count: number; best: number; last: number | null; first: number | null; delta: number | null };

export function progressFor(attempts: Attempt[], questionId: string): Progress {
  const mine = attempts
    .filter((a) => a.question_id === questionId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  if (!mine.length) return { count: 0, best: 0, last: null, first: null, delta: null };
  const first = mine[0].score;
  const last = mine[mine.length - 1].score;
  return { count: mine.length, best: Math.max(...mine.map((a) => a.score)), last, first, delta: mine.length > 1 ? last - first : null };
}

/** Summary for Today and the room's header. `now` is injectable for tests. */
export function practiceSummary(attempts: Attempt[], now = new Date()) {
  const day = (d: Date) => d.toISOString().slice(0, 10);
  const weekAgo = new Date(now.getTime() - 7 * 864e5).toISOString();
  const thisWeek = attempts.filter((a) => a.created_at >= weekAgo).length;
  const recent = [...attempts].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 10);
  const average = recent.length ? Math.round(recent.reduce((n, a) => n + a.score, 0) / recent.length) : null;
  const days = new Set(attempts.map((a) => a.created_at.slice(0, 10)));
  let streak = 0;
  const cursor = new Date(now);
  if (!days.has(day(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  while (days.has(day(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return { total: attempts.length, thisWeek, average, streak, questions: new Set(attempts.map((a) => baseId(a.question_id))).size };
}

export type DeliveryInput = { talkSec: number; pauses: number; longestPauseSec: number } | null;

/** The small record stored with an attempt (kept well under the API's cap). */
export function attemptMetrics(report: AnswerReport, delivery: DeliveryInput) {
  return {
    band: report.band,
    words: report.metrics.words,
    wpm: report.metrics.wpm,
    fillers: report.metrics.fillerCount,
    hedges: report.metrics.hedgeCount,
    star: report.star,
    checks: Object.fromEntries(report.checks.map((c) => [c.id, c.points])),
    ...(delivery ? { talk: delivery.talkSec, pauses: delivery.pauses, longest_pause: delivery.longestPauseSec } : {}),
  };
}
