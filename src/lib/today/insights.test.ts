import { describe, expect, it } from "vitest";
import type { Application } from "@/lib/api/types";
import { blankApplication } from "@/lib/jobs/model";
import { followUps, greeting, pipelineCounts, relativeTime, setupSteps } from "./insights";

const now = new Date("2026-12-16T12:00:00Z");
const app = (over: Partial<Application>): Application =>
  blankApplication({
    id: "x", company: "Acme", role: "Analyst", status: "applied",
    created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-01T00:00:00Z",
    ...over,
  });

describe("today insights", () => {
  it("counts every pipeline status, ignoring unknown ones", () => {
    const c = pipelineCounts([app({}), app({ status: "offer" }), app({ status: "applied" })]);
    expect(c).toEqual({ wishlist: 0, applied: 2, interviewing: 0, offer: 1, rejected: 0 });
  });

  it("suggests follow-ups only for stale applied roles, oldest first", () => {
    const list = followUps(
      [
        app({ id: "a", applied_on: "2026-12-12" }), // 4 days, too soon
        app({ id: "b", applied_on: "2026-12-01" }), // 15 days
        app({ id: "c", applied_on: null, updated_at: "2026-12-08T00:00:00Z" }), // 8 days via updated_at
        app({ id: "d", status: "interviewing", applied_on: "2026-11-01" }), // moving, skip
      ],
      now,
    );
    expect(list.map((f) => [f.app.id, f.days])).toEqual([["b", 15], ["c", 8]]);
  });

  it("marks setup steps done from real state", () => {
    const steps = setupSteps({ hasResume: true, hasPlan: false, hasApplication: true, hasInterview: false, hasLetter: false });
    expect(steps.filter((s) => s.done).map((s) => s.id)).toEqual(["hasResume", "hasApplication"]);
  });

  it("formats relative time", () => {
    expect(relativeTime("2026-12-16T11:59:40Z", now)).toBe("just now");
    expect(relativeTime("2026-12-16T11:15:00Z", now)).toBe("45 min ago");
    expect(relativeTime("2026-12-15T10:00:00Z", now)).toBe("yesterday");
    expect(relativeTime("2026-12-06T12:00:00Z", now)).toBe("10 days ago");
  });

  it("greets by hour", () => {
    expect(greeting(9)).toBe("Good morning");
    expect(greeting(14)).toBe("Good afternoon");
    expect(greeting(20)).toBe("Good evening");
  });
});

describe("upcoming", () => {
  it("keeps future rounds and closing dates inside the horizon, soonest first", async () => {
    const { upcoming } = await import("./insights");
    const job = { id: "j1", company: "Kite", role: "Analyst", status: "applied" as const };
    const ev = (id: string, occurs_at: string) => ({
      id, application_id: "j1", kind: "interview" as const, title: `Round ${id}`, body: null, occurs_at, meta: {}, created_at: occurs_at, job,
    });
    const now = new Date("2027-03-10T09:00:00Z");
    const items = upcoming(
      {
        interviews: [ev("past", "2027-03-09T09:00:00Z"), ev("soon", "2027-03-12T01:00:00Z"), ev("far", "2027-04-30T01:00:00Z")],
        tasks: [],
        deadlines: [
          { date: "2027-03-10", job },
          { date: "2027-03-09", job },
          { date: "2027-03-24", job },
          { date: "2027-03-25", job },
        ],
      },
      now,
      "2027-03-10",
    );
    expect(items.map((i) => (i.kind === "interview" ? i.title : i.day))).toEqual(["2027-03-10", "Round soon", "2027-03-24"]);
  });
});
