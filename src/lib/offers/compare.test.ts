import { describe, expect, it } from "vitest";
import { compareOffers, DEFAULT_WEIGHTS, fmt, money, observations, type OfferLike } from "./compare";

const offer = (over: Partial<OfferLike> = {}): OfferLike => ({
  id: "o1",
  company: "Atlas",
  role: "Analyst",
  currency: "AUD",
  base_salary: 90000,
  bonus: null,
  equity_total: null,
  vesting_years: null,
  sign_on: null,
  relocation: null,
  benefits_value: null,
  pto_days: null,
  work_mode: null,
  start_on: null,
  decide_by: null,
  status: "pending",
  ratings: {},
  ...over,
});

describe("money", () => {
  it("annualises equity and keeps one-offs to the first year", () => {
    const m = money(offer({ bonus: 5000, equity_total: 40000, vesting_years: 4, sign_on: 10000, benefits_value: 2000 }));
    expect(m).toMatchObject({ base: 90000, equityPerYear: 10000, annual: 107000, oneOff: 10000, firstYear: 117000 });
    expect(m.incomplete).toBe(false);
  });
  it("defaults to four-year vesting and marks missing salary", () => {
    expect(money(offer({ equity_total: 20000 })).equityPerYear).toBe(5000);
    expect(money(offer({ base_salary: null })).incomplete).toBe(true);
    expect(money(offer({ base_salary: -5 })).annual).toBe(0);
  });
});

describe("compareOffers", () => {
  const a = offer({ id: "a", company: "Atlas", base_salary: 100000, ratings: { growth: 3, team: 3 } });
  const b = offer({ id: "b", company: "Kite", base_salary: 80000, ratings: { growth: 5, team: 5 } });

  it("scores pay against the best offer in the same currency", () => {
    const [sa, sb] = compareOffers([a, b]);
    expect(sa.factors.find((f) => f.key === "pay")!.score).toBe(5);
    expect(sb.factors.find((f) => f.key === "pay")!.score).toBe(4);
    expect(sb.annualGap).toBe(20000);
    expect(sa.annualGap).toBe(0);
  });
  it("leaves unrated factors out instead of counting them as zero", () => {
    const [sa] = compareOffers([a, b]);
    // pay 5/5 ×3, growth 3/5 ×3, team 3/5 ×2 over weight 8
    expect(sa.total).toBe(Math.round(((3 + 1.8 + 1.2) / 8) * 100));
    expect(sa.coverage).toBeCloseTo(8 / 14);
  });
  it("ranks by the weighted total and follows the user's weights", () => {
    const def = compareOffers([a, b]);
    expect(def.find((s) => s.offer.id === "b")!.rank).toBe(1);
    const payFirst = compareOffers([a, b], { ...DEFAULT_WEIGHTS, pay: 5, growth: 0, team: 0 });
    expect(payFirst.find((s) => s.offer.id === "a")!.rank).toBe(1);
  });
  it("never compares money across currencies", () => {
    const usd = offer({ id: "u", company: "Orbit", currency: "USD", base_salary: 60000 });
    const scored = compareOffers([a, usd]);
    expect(scored.find((s) => s.offer.id === "u")!.factors[0].score).toBe(5);
    expect(observations(scored, "2026-12-16").join(" ")).toMatch(/different currencies/);
  });
});

describe("observations", () => {
  it("speaks only from the user's entries", () => {
    const a = offer({ id: "a", company: "Atlas", base_salary: 100000, ratings: { growth: 2 } });
    const b = offer({ id: "b", company: "Kite", base_salary: 80000, decide_by: "2026-12-17", ratings: { growth: 5, team: 5, mission: 5 } });
    const c = offer({ id: "c", company: "Nil", base_salary: null, status: "pending" });
    const text = observations(compareOffers([a, b, c]), "2026-12-16");
    expect(text[0]).toMatch(/Kite leads/);
    expect(text.join("\n")).toContain(`Atlas is worth ${fmt(20000, "AUD")} a year more than Kite`);
    expect(text.join("\n")).toMatch(/negotiate with Kite/);
    expect(text.join("\n")).toMatch(/Kite: decision due in 1 day/);
    expect(text.join("\n")).toMatch(/Nil: add the base salary/);
  });
  it("ignores declined offers", () => {
    expect(observations(compareOffers([offer({ status: "declined" })]), "2026-12-16")).toEqual([]);
  });
});
