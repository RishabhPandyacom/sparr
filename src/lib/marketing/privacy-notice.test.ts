import { describe, expect, it } from "vitest";
import { PRIVACY_NOTICE_VERSION } from "../privacy";
import { PRIVACY_SECTIONS } from "./privacy-notice";

const text = JSON.stringify(PRIVACY_SECTIONS);

describe("privacy notice", () => {
  it("covers every kind of data and sharing the app has", () => {
    for (const topic of ["cohort", "public profile", "calendar", "referral", "contacts", "recording", "cookies", "JSON", "delete"]) {
      expect(text.toLowerCase(), topic).toContain(topic.toLowerCase());
    }
  });

  it("has unique section ids", () => {
    expect(new Set(PRIVACY_SECTIONS.map((s) => s.id)).size).toBe(PRIVACY_SECTIONS.length);
  });

  it("never claims only the user can see their data, and never says AI", () => {
    expect(text).not.toMatch(/\bonly you\b/i);
    expect(text).not.toMatch(/\bAI\b(?! model)/);
  });

  it("was bumped past the version that predates cohorts and public profiles", () => {
    expect(PRIVACY_NOTICE_VERSION).not.toBe("2026-10-v1");
  });
});
