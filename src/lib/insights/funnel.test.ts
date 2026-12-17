import { describe, expect, it } from "vitest";
import { bySource, funnel, journey, mondayOf, stalled, weeklyActivity, weeklyReview, type AppLike, type EventLike } from "./funnel";

const TODAY = "2026-12-16"; // a Wednesday
const app = (id: string, over: Partial<AppLike> = {}): AppLike => ({
  id,
  company: `Co ${id}`,
  role: "Analyst",
  status: "applied",
  source: "LinkedIn",
  applied_on: "2026-11-20",
  created_at: "2026-11-18T10:00:00Z",
  ...over,
});
const move = (id: string, from: string, to: string, at: string): EventLike => ({
  application_id: id,
  kind: "status",
  occurs_at: `${at}T09:00:00Z`,
  meta: { from, to },
});

describe("journey", () => {
  it("credits stages passed through before a rejection", () => {
    const j = journey(app("a", { status: "rejected" }), [
      move("a", "applied", "interviewing", "2026-11-30"),
      move("a", "interviewing", "rejected", "2026-12-10"),
    ]);
    expect(j).toMatchObject({ reached: 2, interviewOn: "2026-11-30", rejectedOn: "2026-12-10" });
  });
  it("takes the applied date from history when the field is empty", () => {
    const j = journey(app("b", { applied_on: null, status: "applied" }), [move("b", "wishlist", "applied", "2026-12-01")]);
    expect(j.appliedOn).toBe("2026-12-01");
  });
  it("counts a logged interview as reaching the interview stage", () => {
    const j = journey(app("c"), [{ application_id: "c", kind: "interview", occurs_at: "2026-12-20T01:00:00Z" }]);
    expect(j.reached).toBe(2);
  });
  it("leaves a wishlist item at the first stage", () => {
    expect(journey(app("d", { status: "wishlist", applied_on: null }), []).reached).toBe(0);
  });
});

describe("funnel", () => {
  const apps = [
    app("1", { status: "interviewing" }),
    app("2", { status: "offer" }),
    app("3", { status: "rejected" }),
    app("4"),
    app("5"),
    app("6", { status: "wishlist", applied_on: null }),
  ];
  const events = [
    move("1", "applied", "interviewing", "2026-11-30"),
    move("2", "applied", "interviewing", "2026-11-24"),
    move("2", "interviewing", "offer", "2026-12-12"),
    move("3", "applied", "rejected", "2026-12-01"),
  ];
  it("counts each stage and the conversion from the one before", () => {
    const f = funnel(apps, events);
    expect(f.stages.map((s) => s.count)).toEqual([6, 5, 2, 1]);
    expect(f.stages[2].fromPrev).toBeCloseTo(0.4);
    expect(f.responses).toBe(3);
    expect(f.responseRate).toBeCloseTo(0.6);
    expect(f.medianDaysToInterview).toBe(7); // 4 and 10 days
    expect(f.enough).toBe(true);
  });
  it("returns nulls rather than rates for an empty board", () => {
    const f = funnel([], []);
    expect(f.responseRate).toBeNull();
    expect(f.medianDaysToInterview).toBeNull();
    expect(f.enough).toBe(false);
  });
  it("withholds per-source rates below the sample size", () => {
    const rows = bySource([...apps, app("7", { source: "Referral", status: "interviewing" })], events);
    expect(rows[0]).toMatchObject({ source: "LinkedIn", applied: 5, interviews: 2, enough: true });
    expect(rows[0].rate).toBeCloseTo(0.4);
    expect(rows[1]).toMatchObject({ source: "Referral", applied: 1, rate: null, enough: false });
  });
  it("finds applications with no movement for three weeks", () => {
    const s = stalled([app("x", { applied_on: "2026-11-01" }), app("y", { applied_on: "2026-12-10" })], [], TODAY);
    expect(s.map((r) => r.app.id)).toEqual(["x"]);
    expect(s[0].days).toBe(45);
  });
});

describe("weeklyActivity", () => {
  it("buckets by Monday-start week", () => {
    expect(mondayOf(TODAY)).toBe("2026-12-14");
    expect(mondayOf("2026-12-14")).toBe("2026-12-14");
    const w = weeklyActivity(
      [app("1", { applied_on: "2026-12-15", created_at: "2026-12-14T00:00:00Z" }), app("2", { applied_on: "2026-12-08" })],
      [{ application_id: "1", kind: "interview", occurs_at: "2026-12-16T03:00:00Z" }],
      [{ occurs_on: "2026-12-09", kind: "call" }, { occurs_on: "2026-12-09", kind: "note" }],
      TODAY,
      3,
    );
    expect(w.map((x) => x.start)).toEqual(["2026-11-30", "2026-12-07", "2026-12-14"]);
    expect(w[2]).toMatchObject({ saved: 1, applied: 1, interviews: 1 });
    expect(w[1]).toMatchObject({ applied: 1, touches: 1 });
  });
});

describe("weeklyReview", () => {
  it("writes the week from counts only", () => {
    const r = weeklyReview({
      apps: [
        app("1", { applied_on: "2026-12-12" }),
        app("2", { applied_on: "2026-12-14", status: "interviewing", company: "Kite" }),
        app("3", { applied_on: "2026-12-05" }),
        app("4", { applied_on: "2026-10-01", company: "Slowco" }),
        app("5", { status: "wishlist", applied_on: null }),
      ],
      events: [
        move("2", "applied", "interviewing", "2026-12-15"),
        { application_id: "2", kind: "interview", occurs_at: "2026-12-19T01:00:00Z" },
      ],
      touches: [{ occurs_on: "2026-12-11", kind: "coffee" }],
      practice: ["2026-12-13T05:00:00Z"],
      followUpsDue: 2,
      today: TODAY,
    });
    expect(r.range).toEqual({ from: "2026-12-10", to: TODAY });
    expect(r.stats[0]).toEqual({ label: "Applications sent", value: 2, previous: 1 });
    expect(r.headline).toMatch(/Momentum/);
    expect(r.wins.join(" ")).toContain("Kite");
    expect(r.watch.join(" ")).toContain("Slowco");
    expect(r.next[0]).toMatch(/Prepare for 1 interview/);
    expect(r.next.join(" ")).toMatch(/Follow up with 2 contacts/);
    expect(r.text).toContain("Next week");
    expect(r.text).not.toMatch(/\bAI\b|%/);
  });
  it("has something useful to say about an empty week", () => {
    const r = weeklyReview({ apps: [], events: [], today: TODAY });
    expect(r.headline).toMatch(/quiet week/);
    expect(r.next.length).toBe(1);
  });
});

describe("review wording", () => {
  it("never doubles a full stop after a company name, and only says 'up' when it is", () => {
    const r = weeklyReview({
      apps: [
        app("1", { applied_on: "2026-12-12", company: "Tidewater Co.", status: "interviewing" }),
        app("2", { applied_on: "2026-12-05" }),
      ],
      events: [move("1", "applied", "interviewing", "2026-12-14")],
      today: TODAY,
    });
    expect(r.wins.join(" ")).not.toContain("..");
    expect(r.wins.join(" ")).toContain("1 application sent, as many as last week.");
  });
});
