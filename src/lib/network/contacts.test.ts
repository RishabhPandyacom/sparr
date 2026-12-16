import { describe, expect, it } from "vitest";
import {
  addDays,
  awaitingReply,
  cadenceFor,
  draftMessage,
  dueFollowUps,
  lastTouch,
  networkSummary,
  nextFollowUp,
  openPrompts,
  TEMPLATES,
  warmth,
  type ContactLike,
  type TouchLike,
} from "./contacts";

const TODAY = "2026-12-16";
const contact = (over: Partial<ContactLike> = {}): ContactLike => ({
  id: "c1",
  name: "Priya Shah",
  company: "Atlas",
  relationship: "recruiter",
  cadence_days: null,
  follow_up_on: null,
  created_at: "2026-12-01T09:00:00Z",
  ...over,
});
const touch = (occurs_on: string, over: Partial<TouchLike> = {}): TouchLike => ({
  contact_id: "c1",
  kind: "message",
  direction: "out",
  occurs_on,
  ...over,
});

describe("cadence", () => {
  it("uses the relationship default unless the user set one", () => {
    expect(cadenceFor(contact())).toBe(7);
    expect(cadenceFor(contact({ relationship: "mentor" }))).toBe(45);
    expect(cadenceFor(contact({ cadence_days: 10 }))).toBe(10);
  });
  it("adds days across month ends", () => {
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("nextFollowUp", () => {
  it("is due from the day a never-contacted person was added", () => {
    const f = nextFollowUp(contact(), [], TODAY)!;
    expect(f.due).toBe("2026-12-01");
    expect(f.status).toBe("overdue");
    expect(f.reason).toMatch(/not contacted/i);
  });
  it("adds the cadence to the last conversation, ignoring notes", () => {
    const f = nextFollowUp(
      contact(),
      [touch("2026-12-12"), touch("2026-12-15", { kind: "note", direction: null })],
      TODAY,
    )!;
    expect(f.due).toBe("2026-12-19");
    expect(f.status).toBe("soon");
    expect(f.reason).toMatch(/no reply/i);
  });
  it("lets a date the user set win", () => {
    const f = nextFollowUp(contact({ follow_up_on: "2026-12-16" }), [touch("2026-12-15")], TODAY)!;
    expect(f).toMatchObject({ due: "2026-12-16", status: "today", inDays: 0 });
  });
  it("skips archived contacts", () => {
    expect(nextFollowUp(contact({ archived: true }), [], TODAY)).toBeNull();
  });
});

describe("warmth and replies", () => {
  it("rates a recent reply as active and decays with time", () => {
    expect(warmth([touch("2026-12-10", { direction: "in" })], TODAY)).toBe("hot");
    expect(warmth([touch("2026-12-10")], TODAY)).toBe("warm");
    expect(warmth([touch("2026-10-01")], TODAY)).toBe("cool");
    expect(warmth([touch("2026-06-01")], TODAY)).toBe("cold");
    expect(warmth([], TODAY)).toBe("cold");
  });
  it("flags an unanswered message after five days", () => {
    expect(awaitingReply([touch("2026-12-10")], TODAY)).toBe(true);
    expect(awaitingReply([touch("2026-12-14")], TODAY)).toBe(false);
    expect(awaitingReply([touch("2026-12-08"), touch("2026-12-09", { direction: "in" })], TODAY)).toBe(false);
  });
  it("finds the latest conversation", () => {
    expect(lastTouch([touch("2026-12-01"), touch("2026-12-09"), touch("2026-12-05")])?.occurs_on).toBe("2026-12-09");
  });
});

describe("dueFollowUps and summary", () => {
  const people = [
    contact({ id: "a", name: "Ana" }),
    contact({ id: "b", name: "Ben", relationship: "mentor" }),
    contact({ id: "c", name: "Cy", archived: true }),
  ];
  const touches = [
    touch("2026-12-02", { contact_id: "a" }),
    touch("2026-12-03", { contact_id: "a", direction: "in" }),
    touch("2026-12-14", { contact_id: "b", kind: "referral_ask" }),
  ];
  it("lists who is due, most overdue first, without archived people", () => {
    const due = dueFollowUps(people, touches, TODAY);
    expect(due.map((d) => d.contact.id)).toEqual(["a"]);
    expect(dueFollowUps(people, touches, TODAY, 60).map((d) => d.contact.id)).toEqual(["a", "b"]);
  });
  it("summarises the network from logged touches only", () => {
    const s = networkSummary(people, touches, TODAY);
    expect(s).toMatchObject({ contacts: 2, due: 1, touchesThisWeek: 1, referralAsks: 1 });
    expect(s.replyRate).toBe(0.5);
    expect(s.byWarmth).toMatchObject({ hot: 1, warm: 1 });
    expect(networkSummary([], [], TODAY).replyRate).toBeNull();
  });
});

describe("draftMessage", () => {
  it("fills what it knows and leaves prompts for the rest", () => {
    for (const t of TEMPLATES) {
      const d = draftMessage(t.value, { contactName: "Priya Shah", company: "Atlas" });
      expect(d.body).toContain("Hi Priya");
      expect(d.body).toContain("[your name]");
      expect(openPrompts(d.body).length).toBeGreaterThan(0);
      expect(d.body).not.toMatch(/\bAI\b/);
    }
  });
  it("names the job when there is one", () => {
    const d = draftMessage("referral", { contactName: "Priya", role: "Data Analyst", jobCompany: "Kite", myName: "Sam" });
    expect(d.subject).toBe("Data Analyst at Kite");
    expect(d.body).toContain("Sam");
    expect(d.body).not.toContain("[your name]");
  });
});
