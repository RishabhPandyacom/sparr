import { describe, expect, it } from "vitest";
import { CAMPUS } from "./campus";
import { FEATURE_COUNT, FEATURE_GROUPS } from "./features";

const copy = JSON.stringify([FEATURE_GROUPS, CAMPUS]);

describe("features catalogue", () => {
  it("has unique group ids and complete items", () => {
    expect(new Set(FEATURE_GROUPS.map((g) => g.id)).size).toBe(FEATURE_GROUPS.length);
    for (const g of FEATURE_GROUPS) {
      expect(g.items.length).toBeGreaterThanOrEqual(2);
      for (const i of g.items) {
        expect(i.title.length).toBeGreaterThan(3);
        expect(i.body.length).toBeGreaterThan(40);
      }
    }
    expect(FEATURE_COUNT).toBe(FEATURE_GROUPS.flatMap((g) => g.items).length);
  });

  it("never calls the product AI, quotes a statistic or promises an outcome", () => {
    expect(copy).not.toMatch(/\bAI\b/);
    expect(copy).not.toMatch(/\d+\s?%/);
    expect(copy).not.toMatch(/guarantee|get hired|land (a|your) job|#1|best-in-class/i);
  });

  it("is honest that sharing is opt-in", () => {
    expect(copy).toMatch(/off by default/i);
    expect(CAMPUS.never.join(" ")).toMatch(/Notes, contacts/);
  });
});
