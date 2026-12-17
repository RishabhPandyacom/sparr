import { describe, expect, it } from "vitest";
import { csvCell, needsNudge, rate, stageOf, summarize, toCsv, type Snapshot } from "./report";

const snap = (over: Partial<Snapshot> = {}): Snapshot => ({
  member_id: "m", display_name: "Ben Ito", wishlist: 0, applied: 0, interviewing: 0, offer: 0, rejected: 0,
  accepted: 0, interviews_30d: 0, practice_30d: 0, last_active_on: "2027-01-10", ...over,
});
const TODAY = "2027-01-12";

describe("summarize", () => {
  it("counts people at each stage among those sharing", () => {
    const s = summarize(
      [snap({ applied: 3 }), snap({ interviewing: 1 }), snap({ offer: 1 }), snap({ accepted: 1 }), snap({ wishlist: 4 })],
      8,
    );
    expect(s).toMatchObject({ members: 8, sharing: 5, applying: 4, interviewing: 3, withOffer: 2, placed: 1, ratesShown: true });
    expect(s.shareRate).toBeCloseTo(5 / 8);
  });
  it("withholds rates below the sample floor and copes with an empty cohort", () => {
    expect(summarize([snap(), snap()], 10).ratesShown).toBe(false);
    expect(summarize([], 0)).toMatchObject({ shareRate: null, applying: 0, applications: 0 });
  });
  it("totals submitted applications, not wishlist items", () => {
    expect(summarize([snap({ wishlist: 9, applied: 2, rejected: 1 })], 1).applications).toBe(3);
  });
});

describe("rate", () => {
  it("is null for small samples", () => {
    expect(rate(2, 4)).toBeNull();
    expect(rate(2, 5)).toBe("40%");
  });
});

describe("needsNudge", () => {
  it("flags members who have not applied, and members quiet for three weeks, but not placed ones", () => {
    const list = needsNudge(
      [
        snap({ display_name: "Cleo", applied: 0 }),
        snap({ display_name: "Dev", applied: 4, last_active_on: "2026-12-01" }),
        snap({ display_name: "Eli", applied: 4, last_active_on: "2027-01-11" }),
        snap({ display_name: "Fay", accepted: 1, applied: 0 }),
      ],
      TODAY,
    );
    expect(list.map((n) => [n.member.display_name, n.reason])).toEqual([
      ["Cleo", "Has not applied to anything yet"],
      ["Dev", "No activity for 42 days"],
    ]);
  });
  it("does not nudge someone with an interview on the books", () => {
    expect(needsNudge([snap({ interviews_30d: 1 })], TODAY)).toEqual([]);
  });
});

describe("stageOf", () => {
  it("picks the furthest stage", () => {
    expect(stageOf(snap({ accepted: 1, offer: 1 }))).toBe("Placed");
    expect(stageOf(snap({ offer: 1, interviewing: 2 }))).toBe("Offer");
    expect(stageOf(snap({ interviewing: 1 }))).toBe("Interviewing");
    expect(stageOf(snap({ applied: 1 }))).toBe("Applying");
    expect(stageOf(snap())).toBe("Getting started");
  });
});

describe("csv", () => {
  it("neutralises spreadsheet formulas and quotes awkward cells", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell("+61 400")).toBe("'+61 400");
    expect(csvCell("@sum")).toBe("'@sum");
    expect(csvCell("Ito, Ben")).toBe(`"Ito, Ben"`);
    expect(csvCell(-3)).toBe("-3");
    expect(csvCell("plain")).toBe("plain");
  });
  it("writes a header, sorted rows and CRLF endings", () => {
    const csv = toCsv([snap({ display_name: "Zed" }), snap({ display_name: "=evil()" })]);
    const lines = csv.trimEnd().split("\r\n");
    expect(lines[0].startsWith("Name,Stage,Wishlist")).toBe(true);
    expect(lines[1].startsWith("'=evil()")).toBe(true);
    expect(lines[2].startsWith("Zed,")).toBe(true);
    expect(csv.endsWith("\r\n")).toBe(true);
  });
});
