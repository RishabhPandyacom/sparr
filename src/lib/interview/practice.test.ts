import { describe, expect, it } from "vitest";
import { BEHAVIOURAL, ROLE_QUESTIONS } from "./bank";
import { analyzeAnswer } from "./answer";
import { attemptMetrics, baseId, followUp, isFollowUp, nextQuestion, practiceSummary, progressFor, questionsFor, resolveQuestion, type Attempt } from "./practice";

const at = (question_id: string, score: number, created_at: string): Attempt => ({
  id: `${question_id}-${created_at}`, question_id, question_text: "q", score, mode: "typed", created_at,
});

describe("practice", () => {
  it("offers questions by competency and role", () => {
    expect(questionsFor({ kind: "competency", id: "teamwork" }).every((q) => q.competency === "teamwork")).toBe(true);
    const fam = ROLE_QUESTIONS[0].family!;
    expect(questionsFor({ kind: "role", family: fam }).length).toBe(4);
  });

  it("starts with an unanswered question, then the weakest", () => {
    const pool = BEHAVIOURAL.filter((q) => q.competency === "conflict");
    const some = pool.slice(0, 3).map((q, i) => at(q.id, 50 + i, "2026-01-01T00:00:00Z"));
    expect(nextQuestion(pool, some, "x")!.id).toBe(pool[3].id);
    const all = pool.map((q, i) => at(q.id, 90 - i * 10, "2026-01-01T00:00:00Z"));
    expect(nextQuestion(pool, all, "x")!.id).toBe(pool[3].id);
  });

  it("turns the probe into a follow-up question", () => {
    const q = BEHAVIOURAL[0];
    const f = followUp(q, analyzeAnswer("We did it.", { question: q }));
    expect(isFollowUp(f.id)).toBe(true);
    expect(baseId(f.id)).toBe(q.id);
    expect(f.competency).toBe(q.competency);
    expect(resolveQuestion(f.id, f.text)!.text).toBe(f.text);
    expect(resolveQuestion(q.id)!.text).toBe(q.text);
    expect(followUp(f, { probe: "again?" }).id).toBe(f.id);
  });

  it("tracks progress on one question", () => {
    const list = [at("a", 40, "2026-01-01T00:00:00Z"), at("a", 70, "2026-01-03T00:00:00Z"), at("b", 90, "2026-01-02T00:00:00Z")];
    expect(progressFor(list, "a")).toEqual({ count: 2, best: 70, last: 70, first: 40, delta: 30 });
    expect(progressFor(list, "c").count).toBe(0);
  });

  it("counts a streak of practice days", () => {
    const now = new Date("2026-03-10T12:00:00Z");
    const list = [at("a", 50, "2026-03-10T08:00:00Z"), at("a", 60, "2026-03-09T08:00:00Z"), at("b", 70, "2026-03-08T08:00:00Z"), at("b", 70, "2026-03-05T08:00:00Z")];
    const s = practiceSummary(list, now);
    expect(s.streak).toBe(3);
    expect(s.thisWeek).toBe(4);
    expect(s.average).toBe(63);
    // Yesterday still counts until today ends.
    expect(practiceSummary(list.slice(1), now).streak).toBe(2);
  });

  it("keeps stored metrics small", () => {
    const r = analyzeAnswer("When I was at uni I led a team of four and we cut the time by 30%.", { durationSec: 20 });
    const m = attemptMetrics(r, { talkSec: 15, pauses: 1, longestPauseSec: 2.1 });
    expect(JSON.stringify(m).length).toBeLessThan(800);
    expect(m.pauses).toBe(1);
  });
});
