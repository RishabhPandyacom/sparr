import { describe, expect, it } from "vitest";
import { daysUntil, dueLabel, formatDay } from "./dates";

describe("job dates", () => {
  it("formats calendar days without shifting them", () => {
    expect(formatDay("2027-01-14")).toBe("14 Jan");
    expect(formatDay("2027-12-31", { day: "numeric", month: "long", year: "numeric" })).toBe("31 December 2027");
  });
  it("counts whole days across month and year ends", () => {
    expect(daysUntil("2027-01-01", "2026-12-31")).toBe(1);
    expect(daysUntil("2026-12-01", "2026-12-16")).toBe(-15);
  });
  it("labels due dates", () => {
    expect(dueLabel("2026-12-16", "2026-12-16")).toBe("today");
    expect(dueLabel("2026-12-17", "2026-12-16")).toBe("tomorrow");
    expect(dueLabel("2026-12-13", "2026-12-16")).toBe("3 days ago");
    expect(dueLabel("2026-12-20", "2026-12-16")).toBe("in 4 days");
    expect(dueLabel("2027-01-20", "2026-12-16")).toBe("20 Jan");
  });
});

describe("monthGrid", () => {
  it("starts on a Monday and covers the month", async () => {
    const { monthGrid } = await import("./dates");
    const g = monthGrid(2027, 1); // February 2027 starts on a Monday
    expect(g).toHaveLength(42);
    expect(g[0]).toBe("2027-02-01");
    const m = monthGrid(2026, 11); // December 2026 starts on a Tuesday
    expect(m[0]).toBe("2026-11-30");
    expect(m).toContain("2026-12-31");
    expect(m[41]).toBe("2027-01-10");
  });
});

describe("relativeDays", () => {
  it("never falls back to a date", async () => {
    const { relativeDays } = await import("./dates");
    expect(relativeDays("2027-01-30", "2027-01-01")).toBe("in 29 days");
    expect(relativeDays("2027-01-02", "2027-01-01")).toBe("tomorrow");
    expect(relativeDays("2026-12-20", "2027-01-01")).toBe("12 days ago");
  });
});
