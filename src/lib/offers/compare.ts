/**
 * Offer comparison, from the numbers and ratings the user typed in.
 *
 * Deliberately narrow: no tax tables, no cost-of-living index, no currency
 * conversion. Those vary by person and change constantly, and a confident
 * wrong number is worse than none. Offers in different currencies are
 * compared on everything except money, and the screen says so.
 */
import { daysUntil } from "@/lib/jobs/dates";

export type OfferStatus = "pending" | "negotiating" | "accepted" | "declined";

export type OfferLike = {
  id: string;
  company: string;
  role: string;
  currency: string;
  base_salary: number | null;
  /** Expected annual bonus, as an amount. */
  bonus: number | null;
  /** Total equity grant value over the whole vesting period. */
  equity_total: number | null;
  vesting_years: number | null;
  sign_on: number | null;
  relocation: number | null;
  /** Annual value of other benefits the user wants counted (super/401k match, allowances). */
  benefits_value: number | null;
  pto_days: number | null;
  work_mode: "onsite" | "hybrid" | "remote" | null;
  start_on: string | null;
  decide_by: string | null;
  status: OfferStatus;
  /** 1–5 ratings the user gives each factor. */
  ratings: Partial<Record<FactorKey, number>>;
};

export type FactorKey = "pay" | "growth" | "team" | "mission" | "flexibility" | "stability" | "commute";

export const FACTORS: { key: FactorKey; label: string; hint: string; computed?: boolean }[] = [
  { key: "pay", label: "Pay", hint: "Scored from the annual value, best offer = 5", computed: true },
  { key: "growth", label: "Growth", hint: "Learning, scope, promotion path" },
  { key: "team", label: "Team & manager", hint: "People you would work with every day" },
  { key: "mission", label: "Work itself", hint: "How much you want to do this work" },
  { key: "flexibility", label: "Flexibility", hint: "Hours, remote days, leave" },
  { key: "stability", label: "Stability", hint: "Company health, contract type" },
  { key: "commute", label: "Location", hint: "Commute or relocation cost to you" },
];

export type Weights = Record<FactorKey, number>;

export const DEFAULT_WEIGHTS: Weights = {
  pay: 3,
  growth: 3,
  team: 2,
  mission: 2,
  flexibility: 2,
  stability: 1,
  commute: 1,
};

export const OFFER_STATUSES: { value: OfferStatus; label: string }[] = [
  { value: "pending", label: "Deciding" },
  { value: "negotiating", label: "Negotiating" },
  { value: "accepted", label: "Accepted" },
  { value: "declined", label: "Declined" },
];

const n = (v: number | null | undefined) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0);

export type Money = {
  base: number;
  bonus: number;
  equityPerYear: number;
  benefits: number;
  /** Recurring value per year. */
  annual: number;
  /** One-off cash in the first year. */
  oneOff: number;
  firstYear: number;
  /** True when no salary was entered: totals are then partial. */
  incomplete: boolean;
};

export function money(o: OfferLike): Money {
  const years = n(o.vesting_years) || 4;
  const base = n(o.base_salary);
  const bonus = n(o.bonus);
  const equityPerYear = n(o.equity_total) / years;
  const benefits = n(o.benefits_value);
  const annual = base + bonus + equityPerYear + benefits;
  const oneOff = n(o.sign_on) + n(o.relocation);
  return { base, bonus, equityPerYear, benefits, annual, oneOff, firstYear: annual + oneOff, incomplete: !base };
}

export type FactorScore = { key: FactorKey; score: number | null; weight: number; points: number; note: string };

export type Scored<O extends OfferLike> = {
  offer: O;
  money: Money;
  factors: FactorScore[];
  /** 0–100; null when no factor could be scored. */
  total: number | null;
  /** How many weighted factors had a value. */
  coverage: number;
  rank: number;
  /** Difference in annual value from the best same-currency offer (0 for the best). */
  annualGap: number | null;
};

/**
 * Score every offer on the same weighted scale.
 *
 * Pay is scored relative to the best offer in the same currency, as a
 * fraction of 5. Other factors are the user's own 1–5 ratings. A factor with
 * no rating is left out of that offer's total rather than counted as zero,
 * and `coverage` reports how much of the weight was actually scored.
 */
export function compareOffers<O extends OfferLike>(offers: O[], weights: Weights = DEFAULT_WEIGHTS): Scored<O>[] {
  const m = new Map(offers.map((o) => [o.id, money(o)]));
  const bestByCurrency = new Map<string, number>();
  for (const o of offers) {
    const a = m.get(o.id)!.annual;
    bestByCurrency.set(o.currency, Math.max(bestByCurrency.get(o.currency) ?? 0, a));
  }
  const totalWeight = FACTORS.reduce((s, f) => s + Math.max(0, weights[f.key] ?? 0), 0);

  const scored = offers.map((offer) => {
    const mon = m.get(offer.id)!;
    const best = bestByCurrency.get(offer.currency) ?? 0;
    const factors: FactorScore[] = FACTORS.map((f) => {
      const weight = Math.max(0, weights[f.key] ?? 0);
      let score: number | null;
      let note: string;
      if (f.key === "pay") {
        if (mon.annual > 0 && best > 0) {
          score = round1((mon.annual / best) * 5);
          note = mon.annual === best ? `Highest annual value in ${offer.currency}` : `${pct(mon.annual / best)} of the best ${offer.currency} offer`;
        } else {
          score = null;
          note = "Add a salary to score pay";
        }
      } else {
        const r = offer.ratings?.[f.key];
        score = typeof r === "number" && r >= 1 && r <= 5 ? r : null;
        note = score === null ? "Not rated" : `You rated ${score}/5`;
      }
      return { key: f.key, score, weight, points: score === null ? 0 : (score / 5) * weight, note };
    });
    const usedWeight = factors.filter((f) => f.score !== null).reduce((s, f) => s + f.weight, 0);
    const points = factors.reduce((s, f) => s + f.points, 0);
    return {
      offer,
      money: mon,
      factors,
      total: usedWeight > 0 ? Math.round((points / usedWeight) * 100) : null,
      coverage: totalWeight > 0 ? usedWeight / totalWeight : 0,
      rank: 0,
      annualGap: best > 0 && mon.annual > 0 ? best - mon.annual : null,
    };
  });

  const order = [...scored].sort((a, b) => (b.total ?? -1) - (a.total ?? -1) || b.money.annual - a.money.annual);
  order.forEach((s, i) => (s.rank = i + 1));
  return scored;
}

export function mixedCurrencies(offers: OfferLike[]) {
  return new Set(offers.map((o) => o.currency)).size > 1;
}

/**
 * Plain observations drawn only from the user's own entries: where one offer
 * beats another, what is missing, and when a decision is due.
 */
export function observations<O extends OfferLike>(scored: Scored<O>[], today: string): string[] {
  const out: string[] = [];
  const live = scored.filter((s) => s.offer.status !== "declined");
  if (live.length === 0) return out;

  const top = [...live].sort((a, b) => a.rank - b.rank)[0];
  if (live.length > 1 && top.total !== null) {
    out.push(`${top.offer.company} leads on your weights with ${top.total}/100.`);
  }

  const byCurrency = new Map<string, Scored<O>[]>();
  for (const s of live) byCurrency.set(s.offer.currency, [...(byCurrency.get(s.offer.currency) ?? []), s]);
  for (const [cur, group] of byCurrency) {
    const paid = group.filter((s) => s.money.annual > 0).sort((a, b) => b.money.annual - a.money.annual);
    if (paid.length >= 2) {
      const [a, b] = paid;
      out.push(
        `${a.offer.company} is worth ${fmt(a.money.annual - b.money.annual, cur)} a year more than ${b.offer.company} on the numbers you entered.`,
      );
      if (top.offer.id !== a.offer.id && top.offer.currency === cur) {
        out.push(
          `Your top pick pays less than ${a.offer.company}: that gap is a concrete figure to raise if you negotiate with ${top.offer.company}.`,
        );
      }
    }
  }

  for (const s of live) {
    if (s.money.incomplete) out.push(`${s.offer.company}: add the base salary so pay can be compared.`);
    else if (s.coverage < 0.6) out.push(`${s.offer.company}: rate the remaining factors for a fairer score.`);
    if (s.offer.decide_by && s.offer.status !== "accepted") {
      const d = daysUntil(s.offer.decide_by, today);
      if (d < 0) out.push(`${s.offer.company}: the decision date passed ${-d} day${-d === 1 ? "" : "s"} ago.`);
      else if (d <= 3) out.push(`${s.offer.company}: decision due ${d === 0 ? "today" : `in ${d} day${d === 1 ? "" : "s"}`}.`);
    }
  }
  if (mixedCurrencies(live.map((s) => s.offer))) {
    out.push("Offers are in different currencies, so pay is scored within each currency only. Convert them yourself if you want a single comparison.");
  }
  return out;
}

export function fmt(v: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-AU", { style: "currency", currency, maximumFractionDigits: 0 }).format(v);
  } catch {
    return `${currency} ${Math.round(v).toLocaleString("en-AU")}`;
  }
}

const round1 = (v: number) => Math.round(v * 10) / 10;
const pct = (v: number) => `${Math.round(v * 100)}%`;
