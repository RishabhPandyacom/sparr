/**
 * The rule-based interviewer behind chat mock interviews.
 *
 * It plans five questions from the topic (an opener, behavioural questions on
 * the competencies the topic points to, a role question when the topic names
 * a role), asks one at a time, and when an answer is thin it asks the
 * follow-up a real interviewer would, chosen by the answer rubric. At the end
 * it scores each question, with its follow-up answers folded in, and writes
 * feedback from the checks that passed and failed most often.
 *
 * Deterministic for a given seed (the session id), so a session reloads to
 * the same questions. It sits behind the AI provider interface: a real model
 * could replace it without touching the interview screens.
 */
import { analyzeAnswer, type AnswerReport } from "./answer";
import { ALL_QUESTIONS, BEHAVIOURAL, COMPETENCIES, ROLE_QUESTIONS, hash, seededShuffle, signalHits, type CompetencyId, type Question } from "./bank";
import { matchRoleFamily } from "@/lib/resume/roleLibrary";

export const CHAT_TURNS = 5;

export type InterviewSetup = { topic?: string | null; difficulty?: string | null; seed: string };
export type ChatTurn = { question: string; answer?: string | null; /** Caller's id for the question row. */ ref?: string };

const FOLLOW_UP_BELOW: Record<string, number> = { easy: 45, medium: 60, hard: 75 };
const DEFAULT_COMPETENCIES: CompetencyId[] = ["problem-solving", "teamwork", "failure", "initiative"];

/** Five planned questions. Follow-ups take the place of the last ones. */
export function planInterview({ topic, seed }: InterviewSetup): Question[] {
  const text = (topic ?? "").trim();
  const family = text ? matchRoleFamily(text) : null;
  const hasRole = !!family && family.id !== "generalist";

  const fromTopic = COMPETENCIES.filter((c) => c.id !== "motivation")
    .map((c) => ({ id: c.id, n: signalHits(` ${text.toLowerCase()} `, c).total + (text.toLowerCase().includes(c.label.toLowerCase()) ? 2 : 0) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .map((x) => x.id);
  const competencies = [...new Set([...fromTopic, ...seededShuffle(DEFAULT_COMPETENCIES, seed)])];

  const pick = (pool: Question[], salt: string) => seededShuffle(pool, `${seed}:${salt}`)[0];
  const behavioural = (id: CompetencyId) => pick(BEHAVIOURAL.filter((q) => q.competency === id), id);
  const opener = pick(BEHAVIOURAL.filter((q) => q.competency === "motivation"), "motivation");

  const plan: Question[] = [opener, behavioural(competencies[0])];
  if (hasRole) {
    const roleQs = seededShuffle(ROLE_QUESTIONS.filter((q) => q.family === family.id), `${seed}:role`);
    plan.push(roleQs[0], behavioural(competencies[1]), roleQs[1] ?? behavioural(competencies[2]));
  } else {
    plan.push(behavioural(competencies[1]), behavioural(competencies[2]), behavioural(competencies[3]));
  }
  return plan.slice(0, CHAT_TURNS);
}

/** The bank question a stored prompt asks, if any (prompts carry a short lead-in). */
export function identifyQuestion(prompt: string): Question | null {
  return ALL_QUESTIONS.find((q) => prompt.includes(q.text)) ?? null;
}

const ACK = ["Thanks.", "Okay, thank you.", "Got it, thanks.", "Thanks, that's helpful context.", "Understood."];
const PUSH = ["Let me pick up on that.", "I'd like to go a bit deeper there.", "Before we move on:", "One follow-up on that."];

/** The interviewer's next line, or null when the interview is over. */
export function nextChatQuestion(setup: InterviewSetup, turns: ChatTurn[]): string | null {
  const plan = planInterview(setup);
  if (turns.length === 0) {
    const name = setup.topic?.trim() ? ` on ${setup.topic.trim()}` : "";
    return `Thanks for making the time. This is a ${CHAT_TURNS}-question practice interview${name}. Answer as you would in the room: specific examples, and what you did. ${plan[0].text}`;
  }
  if (turns.length >= CHAT_TURNS) return null;

  const last = turns[turns.length - 1];
  const lastQ = identifyQuestion(last.question);
  const askedPlan = turns.map((t) => identifyQuestion(t.question)).filter((q): q is Question => !!q).length;
  const salt = hash(`${setup.seed}:${turns.length}`);

  // A thin answer to a planned question earns a follow-up, once.
  const threshold = FOLLOW_UP_BELOW[setup.difficulty ?? "medium"] ?? 60;
  if (lastQ && last.answer) {
    const r = analyzeAnswer(last.answer, { question: lastQ });
    if (r.score < threshold) return `${PUSH[salt % PUSH.length]} ${r.probe}`;
  }

  const next = plan[askedPlan] ?? plan[plan.length - 1];
  const lead = turns.length === CHAT_TURNS - 1 ? "Last question." : ACK[salt % ACK.length];
  return `${lead} ${next.text}`;
}

export type ChatItem = { question: Question; prompt: string; answer: string; followUps: number; report: AnswerReport; ref?: string };
export type ChatReport = {
  score: number;
  items: ChatItem[];
  strengths: string[];
  improve: string[];
  text: string;
};

const STRENGTH: Record<string, string> = {
  situation: "You set the scene before diving in.",
  task: "You made your goal or responsibility clear.",
  action: "You explained what you did, step by step.",
  result: "You closed answers with an outcome.",
  specific: "You used real numbers to show scale and impact.",
  ownership: "It was clear what you personally did.",
  length: "Your answers were a good length.",
  delivery: "You answered without filler or hedging.",
  relevance: "You covered what the role questions were after.",
  reasoning: "You explained why, not just what.",
  example: "You backed up role answers with real examples.",
};

/**
 * Scores the transcript. Follow-up answers are folded into the answer to the
 * question they followed, the way an interviewer hears it.
 */
export function chatReport(turns: ChatTurn[]): ChatReport {
  const items: ChatItem[] = [];
  for (const t of turns) {
    const q = identifyQuestion(t.question);
    const answer = (t.answer ?? "").trim();
    if (q || !items.length) {
      items.push({ question: q ?? { id: "opening", text: t.question, kind: "behavioural", listenFor: [] }, prompt: t.question, answer, followUps: 0, report: analyzeAnswer(""), ref: t.ref });
    } else if (answer) {
      const prev = items[items.length - 1];
      prev.answer = `${prev.answer}\n\n${answer}`.trim();
      prev.followUps += 1;
    }
  }
  const answered = items.filter((i) => i.answer);
  for (const i of items) i.report = analyzeAnswer(i.answer, { question: i.question });

  // Unanswered questions count as zero.
  const score = items.length ? Math.round(items.reduce((n, i) => n + (i.answer ? i.report.score : 0), 0) / items.length) : 0;

  const tally = new Map<string, { pass: number; total: number; worst: { gap: number; detail: string } | null; label: string }>();
  for (const i of answered) {
    for (const c of i.report.checks) {
      const t = tally.get(c.id) ?? { pass: 0, total: 0, worst: null, label: c.label };
      t.total += 1;
      if (c.status === "pass") t.pass += 1;
      const gap = c.max - c.points;
      if (gap > 0 && (!t.worst || gap > t.worst.gap)) t.worst = { gap, detail: c.detail };
      tally.set(c.id, t);
    }
  }
  const entries = [...tally.entries()];
  const strengths = entries
    .filter(([, t]) => t.total && t.pass / t.total >= 0.6)
    .sort((a, b) => b[1].pass / b[1].total - a[1].pass / a[1].total)
    .map(([id]) => STRENGTH[id])
    .filter(Boolean)
    .slice(0, 3);
  const improve = entries
    .filter(([, t]) => t.worst && t.pass / t.total < 0.6)
    .sort((a, b) => a[1].pass / a[1].total - b[1].pass / b[1].total || (b[1].worst?.gap ?? 0) - (a[1].worst?.gap ?? 0))
    .map(([, t]) => `${t.label}: ${t.worst!.detail}`)
    .slice(0, 3);

  const band = score >= 80 ? "Strong" : score >= 65 ? "Good" : score >= 45 ? "Developing" : "Needs work";
  const lines = [
    `Overall: ${score}/100 (${band}) across ${items.length} ${items.length === 1 ? "question" : "questions"}${answered.length < items.length ? `, ${items.length - answered.length} unanswered` : ""}.`,
    "",
    "What went well",
    ...(strengths.length ? strengths.map((s) => `- ${s}`) : ["- Nothing consistent yet. Each answer below says what to add."]),
    "",
    "What to work on",
    ...(improve.length ? improve.map((s) => `- ${s}`) : ["- Keep practising out loud until the answers come easily."]),
    "",
    "These scores come from a published checklist that looks for the shape of a strong answer: context, your own actions, a measurable result and a sensible length. It can't judge whether a story is true or impressive.",
  ];
  return { score, items, strengths, improve, text: lines.join("\n") };
}
