import { describe, expect, it } from "vitest";
import { TOOLS } from "./tools";

describe("tools catalogue", () => {
  it("has unique slugs and complete copy", () => {
    expect(new Set(TOOLS.map((t) => t.slug)).size).toBe(TOOLS.length);
    for (const t of TOOLS) {
      expect(t.metaTitle.length).toBeLessThanOrEqual(90);
      expect(t.metaDescription.length).toBeGreaterThan(80);
      expect(t.metaDescription.length).toBeLessThanOrEqual(320);
      expect(t.steps).toHaveLength(3);
      expect(t.faq.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("never calls the tools AI and never quotes a statistic", () => {
    const text = JSON.stringify(TOOLS);
    expect(text).not.toMatch(/\bAI\b/);
    expect(text).not.toMatch(/\d+\s?%/);
  });
});
