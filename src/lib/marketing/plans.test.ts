import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PLANS, formatPrice } from "./plans";
import { FAQ } from "./faq";

const seed = readFileSync(join(process.cwd(), "supabase/seed.sql"), "utf8");

describe("marketing plans mirror the database seed", () => {
  for (const plan of PLANS) {
    it(`${plan.slug}: price matches subscription_plans seed`, () => {
      const row = new RegExp(`\\('${plan.slug}',\\s*'[^']+',\\s*(\\d+),`).exec(seed);
      expect(row, `no seed row for ${plan.slug}`).not.toBeNull();
      expect(Number(row![1])).toBe(plan.priceCents);
    });
  }

  it("free plan interview allowance matches the seed (3 a month)", () => {
    expect(seed).toMatch(/\('free',[^)]*, 0, 'month', 3,/);
    expect(PLANS.find((p) => p.slug === "free")!.features[0]).toMatch(/^3 mock interviews/);
  });

  it("never claims AI on a rule-based product", () => {
    const text = JSON.stringify([PLANS, FAQ]).toLowerCase();
    expect(text).not.toMatch(/ai-powered|powered by ai|ai feedback/);
  });

  it("formats prices", () => {
    expect(formatPrice(0)).toBe("$0");
    expect(formatPrice(1900)).toBe("$19");
  });
});

describe("faq", () => {
  it("has unique, non-empty questions and answers", () => {
    const qs = FAQ.map((f) => f.q);
    expect(new Set(qs).size).toBe(qs.length);
    for (const f of FAQ) {
      expect(f.q.length).toBeGreaterThan(5);
      expect(f.a.length).toBeGreaterThan(20);
    }
  });
});
