import { describe, expect, it } from "vitest";
import { CHAT_TURNS, chatReport, identifyQuestion, nextChatQuestion, planInterview, type ChatTurn } from "./interviewer";
import { MCQ_SETS, explainFor, pickMcq, setsForTopic } from "./mcq";

const STRONG =
  "When I was working part-time at a café during my second year, our weekend roster kept clashing with uni timetables. " +
  "My task was to stop the last-minute shift swaps. I built a shared availability sheet, I asked each of the 12 staff to update it by Thursday, " +
  "and I checked it every Friday before publishing the roster. As a result, last-minute swaps fell from about six a week to one within a month, " +
  "and the manager kept the system after I left. I learned that a simple process people actually use beats a clever one.";

describe("interviewer", () => {
  it("plans five distinct questions, opening with motivation", () => {
    const plan = planInterview({ topic: "Data analyst", seed: "s1" });
    expect(plan).toHaveLength(CHAT_TURNS);
    expect(plan[0].competency).toBe("motivation");
    expect(new Set(plan.map((q) => q.id)).size).toBe(CHAT_TURNS);
    expect(plan.some((q) => q.kind === "role" && q.family === "data-analyst")).toBe(true);
    expect(planInterview({ topic: "Data analyst", seed: "s1" })).toEqual(plan);
  });

  it("uses competencies a topic names", () => {
    const plan = planInterview({ topic: "leadership", seed: "x" });
    expect(plan[1].competency).toBe("leadership");
    expect(plan.every((q) => q.kind !== "role")).toBe(true);
  });

  it("follows up on a thin answer once, then moves on", () => {
    const setup = { topic: "", difficulty: "medium", seed: "abc" };
    const first = nextChatQuestion(setup, [])!;
    expect(identifyQuestion(first)).not.toBeNull();
    const t1: ChatTurn[] = [{ question: first, answer: "I like the company." }];
    const probe = nextChatQuestion(setup, t1)!;
    expect(identifyQuestion(probe)).toBeNull();
    const t2 = [...t1, { question: probe, answer: "It's a good place to learn." }];
    const second = nextChatQuestion(setup, t2)!;
    expect(identifyQuestion(second)!.id).toBe(planInterview(setup)[1].id);
    // A strong answer moves straight on.
    const t3 = [...t2, { question: second, answer: STRONG }];
    expect(identifyQuestion(nextChatQuestion(setup, t3)!)).not.toBeNull();
  });

  it("ends after five questions", () => {
    const turns: ChatTurn[] = Array.from({ length: CHAT_TURNS }, (_, i) => ({ question: `q${i}`, answer: "a" }));
    expect(nextChatQuestion({ seed: "s" }, turns)).toBeNull();
  });

  it("folds follow-ups into the question they followed and scores honestly", () => {
    const setup = { seed: "r" };
    const plan = planInterview(setup);
    const turns: ChatTurn[] = [
      { question: `Intro. ${plan[1].text}`, answer: "We worked on it together." },
      { question: "Before we move on: What did you personally do, step by step?", answer: STRONG },
      { question: `Thanks. ${plan[2].text}`, answer: "" },
    ];
    const r = chatReport(turns);
    expect(r.items).toHaveLength(2);
    expect(r.items[0].followUps).toBe(1);
    expect(r.items[0].report.score).toBeGreaterThan(60);
    expect(r.items[1].answer).toBe("");
    expect(r.score).toBe(Math.round(r.items[0].report.score / 2));
    expect(r.text).toMatch(/1 unanswered/);
    expect(r.text).not.toMatch(/\bAI\b|LLM|mock/i);
  });
});

describe("mcq bank", () => {
  it("has well-formed questions", () => {
    const ids = new Set<string>();
    for (const s of MCQ_SETS) {
      for (const i of s.items) {
        expect(ids.has(i.id)).toBe(false);
        ids.add(i.id);
        expect(new Set(i.options).size).toBe(4);
        expect(i.explain.length).toBeGreaterThan(20);
      }
    }
    expect(ids.size).toBeGreaterThanOrEqual(45);
  });

  it("picks sets from the topic", () => {
    expect(setsForTopic("Data analyst").map((s) => s.id)).toEqual(["data"]);
    expect(setsForTopic("React frontend").map((s) => s.id)).toEqual(["web"]);
    expect(setsForTopic("").length).toBe(MCQ_SETS.length);
    expect(setsForTopic("underwater basket weaving").length).toBe(MCQ_SETS.length);
  });

  it("deals five questions with the answer key tracking shuffled options", () => {
    const qs = pickMcq({ topic: "SQL", difficulty: "hard", seed: "sess-1" });
    expect(qs).toHaveLength(5);
    expect(new Set(qs.map((q) => q.id)).size).toBe(5);
    for (const q of qs) {
      const item = MCQ_SETS.flatMap((s) => s.items).find((i) => i.id === q.id)!;
      expect(q.options.find((o) => o.key === q.correct_option_key)!.text).toBe(item.options[item.answer]);
      expect(explainFor(q.prompt)).toBe(item.explain);
    }
    expect(pickMcq({ topic: "SQL", difficulty: "hard", seed: "sess-1" })).toEqual(qs);
    // The correct option isn't always in the same position.
    const many = pickMcq({ seed: "spread", count: 12 });
    expect(new Set(many.map((q) => q.correct_option_key)).size).toBeGreaterThan(1);
  });
});
