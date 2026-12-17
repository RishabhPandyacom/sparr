/**
 * Interview answer rubric.
 *
 * Scores one answer, typed or transcribed, out of 100. Every point comes from
 * a named check the person can read, and each check says how to earn it. It
 * also picks the single follow-up an interviewer would most likely ask next,
 * which drives the practice room and the chat interviewer.
 *
 * Heuristics, not judgement: it looks for the shape of a strong answer
 * (context, a personal action, a measurable result, a reasonable length,
 * clean delivery), not for whether the story is true or impressive.
 */
import type { Question } from "./bank";

export type CheckStatus = "pass" | "warn" | "fail";
export type AnswerCheck = { id: string; label: string; status: CheckStatus; points: number; max: number; detail: string };

export type StarParts = { situation: boolean; task: boolean; action: boolean; result: boolean };

export type AnswerMetrics = {
  words: number;
  /** Words per minute, when a duration is known. */
  wpm: number | null;
  numbers: number;
  iCount: number;
  weCount: number;
  fillers: { word: string; count: number }[];
  fillerCount: number;
  hedges: { word: string; count: number }[];
  hedgeCount: number;
};

export type AnswerReport = {
  score: number;
  band: "Strong" | "Good" | "Developing" | "Needs work";
  star: StarParts;
  metrics: AnswerMetrics;
  checks: AnswerCheck[];
  /** The follow-up an interviewer would most likely ask next. */
  probe: string;
  /** The one thing to fix first. */
  focus: string;
};

export type AnswerOptions = {
  question?: Pick<Question, "kind" | "listenFor" | "text"> | null;
  /** Seconds spoken, for pace. */
  durationSec?: number | null;
};

// ── vocabulary ──────────────────────────────────────────────────────────────

const SITUATION = [
  /\bwhen i (was|worked|joined|started)\b/, /\bat my (last|previous|first|part-time|current)\b/, /\bduring (my|our|the|a)\b/,
  /\b(last|this) (year|semester|term|summer|month)\b/, /\bin (19|20)\d\d\b/, /\bin my (role|job|internship|placement|degree|course|final year|team)\b/,
  /\bwhile (i was|working|studying)\b/, /\bthe (situation|context|background) (was|is)\b/, /\bwe had\b/, /\bthere was\b/, /\bour team\b/,
  /\bat (university|uni|school|college)\b/, /\bas (a|an|the) [a-z]+ (at|for|in)\b/,
];
const TASK = [
  /\bmy (job|role|task|responsibility|goal|aim) (was|is)\b/, /\bi was (responsible|asked|tasked|in charge|hired)\b/, /\bi (needed|had|wanted) to\b/,
  /\bthe (goal|aim|objective|challenge|problem|task) was\b/, /\bwe (needed|had) to\b/, /\bour (goal|aim|target) was\b/, /\bi was supposed to\b/,
];
const RESULT = [
  /\bas a result\b/, /\bthe (result|outcome|impact) (was|is)\b/, /\bwhich (meant|led|resulted|saved|cut|reduced|increased|helped)\b/,
  /\b(this|that|it) (meant|led|resulted|saved|cut|reduced|increased|improved|helped)\b/, /\bin the end\b/, /\b(we|i) (ended up|finished|delivered|launched|shipped|won|hit|met|exceeded)\b/,
  /\b(reduced|increased|improved|grew|saved|cut|doubled|halved|raised)\b.*\d/, /\bi (learned|learnt|now)\b/, /\bfeedback (was|from)\b/, /\bwhat i('d| would) do differently\b/,
];
const PAST_ACTION =
  /\bi (\w+ed|built|led|ran|made|wrote|set|took|spoke|met|began|drove|sent|gave|found|chose|held|kept|brought|sold|taught|thought|went|did|got|put|told|asked|called|decided|started|created|organised|organized|suggested|proposed|reached|worked|focused|focussed|split|broke|read|rewrote|tested|checked|talked|pulled|pushed|pitched|mapped)\b/g;

const FILLERS: [string, RegExp][] = [
  ["um", /\b(um+|umm+)\b/g],
  ["uh", /\b(uh+|er+|erm+|ah+)\b/g],
  ["like", /(,\s*like,|\blike,\s|\bi was like\b|\bit was like\b|\bwas just like\b)/g],
  ["you know", /\byou know\b(?!\s+(what|how|that|when|where|why))/g],
  ["basically", /\bbasically\b/g],
  ["actually", /\bactually\b/g],
  ["literally", /\bliterally\b/g],
  ["I mean", /\bi mean\b/g],
  ["so yeah", /\bso,? yeah\b/g],
];
const HEDGES: [string, RegExp][] = [
  ["I think", /\bi think\b/g],
  ["I guess", /\bi guess\b/g],
  ["maybe", /\bmaybe\b/g],
  ["probably", /\bprobably\b/g],
  ["kind of", /\bkind of\b/g],
  ["sort of", /\bsort of\b/g],
  ["I feel like", /\bi feel like\b/g],
  ["hopefully", /\bhopefully\b/g],
];

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
const any = (s: string, list: RegExp[]) => list.some((re) => re.test(s));

export function answerMetrics(text: string, durationSec?: number | null): AnswerMetrics {
  const raw = text.trim();
  const s = ` ${raw.toLowerCase().replace(/[’']/g, "'")} `;
  const words = raw ? raw.split(/\s+/).filter(Boolean).length : 0;
  const tally = (list: [string, RegExp][]) =>
    list.map(([word, re]) => ({ word, count: count(s, re) })).filter((x) => x.count > 0);
  const fillers = tally(FILLERS);
  const hedges = tally(HEDGES);
  return {
    words,
    wpm: durationSec && durationSec >= 5 ? Math.round((words / durationSec) * 60) : null,
    numbers: count(raw, /\d+([.,]\d+)?\s?(%|percent|k\b|x\b|hours?|days?|weeks?|minutes?|people|users|customers|students)?|\b(one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|hundred|thousand|half|double|twice)\b/gi),
    iCount: count(s, /\b(i|i'm|i've|i'd|i'll|me|my|myself)\b/g),
    weCount: count(s, /\b(we|we're|we've|we'd|us|our|ourselves)\b/g),
    fillers,
    fillerCount: fillers.reduce((n, f) => n + f.count, 0),
    hedges,
    hedgeCount: hedges.reduce((n, h) => n + h.count, 0),
  };
}

export function detectStar(text: string): StarParts {
  const s = ` ${text.toLowerCase().replace(/[’']/g, "'")} `;
  return {
    situation: any(s, SITUATION),
    task: any(s, TASK),
    action: (s.match(PAST_ACTION) ?? []).length >= 1,
    result: any(s, RESULT),
  };
}

function lengthBand(kind: Question["kind"] | undefined): [number, number] {
  if (kind === "motivation") return [60, 260];
  if (kind === "role") return [60, 320];
  return [120, 380];
}

export function analyzeAnswer(text: string, opts: AnswerOptions = {}): AnswerReport {
  const kind = opts.question?.kind ?? "behavioural";
  const m = answerMetrics(text, opts.durationSec);
  const star = detectStar(text);
  const lower = text.toLowerCase();
  const checks: AnswerCheck[] = [];
  const add = (id: string, label: string, points: number, max: number, detail: string) =>
    checks.push({ id, label, points, max, status: points >= max ? "pass" : points > 0 ? "warn" : "fail", detail });

  if (kind === "behavioural") {
    add("situation", "Sets the scene", star.situation ? 8 : 0, 8,
      star.situation ? "You gave the context first." : "Open with one or two sentences of context: where you were and what was going on.");
    add("task", "Says what you had to do", star.task ? 7 : 0, 7,
      star.task ? "Your goal or responsibility is clear." : "Say what you were responsible for, or what the goal was, before the actions.");
    add("action", "Explains your actions", star.action ? 15 : 0, 15,
      star.action ? "You described what you did, in the first person." : "This is the heart of the answer: say what you did, step by step, starting sentences with “I”.");
    add("result", "Ends with a result", star.result ? 15 : 0, 15,
      star.result ? "You closed with an outcome." : "Finish with what changed because of you, and what you learned.");
  } else {
    const touched = (opts.question?.listenFor ?? []).filter((t) =>
      t.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3).some((w) => lower.includes(w)),
    );
    const want = Math.min(2, opts.question?.listenFor.length ?? 0);
    add("relevance", "Answers the question", want === 0 || touched.length >= want ? 20 : touched.length ? 10 : 0, 20,
      want === 0 || touched.length >= want
        ? "You covered what this question is usually after."
        : `Strong answers usually touch on: ${(opts.question?.listenFor ?? []).slice(0, 4).join(", ")}.`);
    const reasons = count(lower, /\b(because|so that|which means|that's why|the reason|trade-?off|instead of|rather than)\b/g);
    add("reasoning", "Explains the why", reasons >= 2 ? 15 : reasons ? 8 : 0, 15,
      reasons >= 2 ? "You explained your reasoning, not just the steps." : "Say why: “because…”, “the trade-off is…”, “I'd do X rather than Y since…”.");
    add("example", "Uses a real example", star.action || /\bfor example|for instance|when i\b/.test(lower) ? 10 : 0, 10,
      star.action ? "You grounded it in something you've done." : "Back it up with one thing you've actually done, even briefly.");
  }

  add("specific", "Specific and measurable", m.numbers >= 2 ? 15 : m.numbers === 1 ? 10 : 0, 15,
    m.numbers >= 2 ? "Numbers make the scale and result concrete." : m.numbers === 1 ? "Good: one number. A second (time, people, before and after) makes it stick." : "Add a real number: how many, how long, how much changed. Never estimate one you don't know.");

  const own = m.iCount + m.weCount === 0 ? 0 : m.iCount / (m.iCount + m.weCount);
  if (kind !== "role") {
    add("ownership", "Clear about your part", own >= 0.6 ? 10 : own >= 0.4 ? 5 : 0, 10,
      own >= 0.6 ? "It's clear what you personally did." : `You said “we” ${m.weCount} times and “I” ${m.iCount}. Interviewers hire you, not the team: say what you did.`);
  }

  const [lo, hi] = lengthBand(kind);
  add("length", "Right length", m.words >= lo && m.words <= hi ? 15 : m.words >= lo * 0.6 && m.words <= hi * 1.3 ? 8 : 0, 15,
    m.words < lo ? `${m.words} words is short. Aim for about ${lo}–${hi}: roughly one to two minutes spoken.`
      : m.words > hi ? `${m.words} words is long. Aim for ${lo}–${hi}; cut the background and keep the action and result.`
      : `${m.words} words: about right.`);

  const per100 = m.words ? ((m.fillerCount + m.hedgeCount) / m.words) * 100 : 0;
  add("delivery", "Confident delivery", per100 <= 2 ? 10 : per100 <= 5 ? 5 : 0, 10,
    m.fillerCount + m.hedgeCount === 0 ? "No filler words or hedges."
      : `${[...m.fillers, ...m.hedges].map((f) => `“${f.word}” ×${f.count}`).join(", ")}. A short pause sounds more confident than a filler.`);

  if (m.wpm != null) {
    add("pace", "Comfortable pace", m.wpm >= 110 && m.wpm <= 175 ? 5 : m.wpm >= 90 && m.wpm <= 200 ? 3 : 0, 5,
      m.wpm > 175 ? `${m.wpm} words a minute is fast. Slow down and pause between steps.`
        : m.wpm < 110 ? `${m.wpm} words a minute is slow. Practise until the outline comes easily.`
        : `${m.wpm} words a minute: easy to follow.`);
  }

  const got = checks.reduce((n, c) => n + c.points, 0);
  const max = checks.reduce((n, c) => n + c.max, 0);
  const score = max ? Math.round((got / max) * 100) : 0;
  const band = score >= 80 ? "Strong" : score >= 65 ? "Good" : score >= 45 ? "Developing" : "Needs work";

  // The biggest gap decides both the follow-up and the focus.
  const gap = [...checks].filter((c) => c.points < c.max).sort((a, b) => b.max - b.points - (a.max - a.points))[0];
  const PROBES: Record<string, string> = {
    action: "What did you personally do, step by step?",
    result: "What was the outcome, and how did you know it worked?",
    situation: "Can you give me a bit more context: where were you, and what was going on?",
    task: "What exactly were you responsible for?",
    specific: "Can you put a number on that: how many, how long, or how much it changed?",
    ownership: "You mentioned the team a lot. What was your part specifically?",
    length: m.words < lo ? "Tell me more. What happened next?" : "If you had thirty seconds, what's the one thing I should remember from that?",
    delivery: "Take a moment, then give me the short version.",
    pace: "Take a moment, then give me the short version.",
    relevance: `How would you approach ${opts.question?.listenFor?.[0] ?? "that"}?`,
    reasoning: "Why that approach rather than another?",
    example: "Can you give me an example from something you've done?",
  };
  const probe = gap ? PROBES[gap.id] : kind === "behavioural" ? "What would you do differently if you faced that again?" : "What would change if the scale were ten times bigger?";
  const focus = gap ? gap.detail : "This answer has the shape interviewers look for. Practise saying it out loud until it's natural.";

  return { score, band, star, metrics: m, checks, probe, focus };
}
