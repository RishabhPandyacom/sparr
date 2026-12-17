import { describe, expect, it } from "vitest";
import type { Agenda, Contact, Offer } from "@/lib/api/types";
import { buildDigest } from "./digest";

const NOW = new Date(2027, 0, 12, 9, 0); // 12 Jan 2027, 9am local
const at = (dayOffset: number, hour: number) => new Date(2027, 0, 12 + dayOffset, hour, 0).toISOString();
const ymd = (offset: number) => `2027-01-${String(12 + offset).padStart(2, "0")}`;
const job = { id: "j1", company: "Tidewater", role: "Analyst", status: "interviewing" as const };

const empty: Agenda = { interviews: [], tasks: [], deadlines: [] };
const prefs = { lead_days: 2, include_followups: true };
const run = (agenda: Partial<Agenda> = {}, extra: { contacts?: Contact[]; offers?: Offer[]; prefs?: typeof prefs } = {}) =>
  buildDigest({ agenda: { ...empty, ...agenda }, contacts: extra.contacts ?? [], touches: [], offers: extra.offers ?? [], prefs: extra.prefs ?? prefs, now: NOW });

const interview = (offset: number, hour = 14) =>
  ({ id: `e${offset}`, application_id: "j1", kind: "interview", title: "Panel round", body: null, occurs_at: at(offset, hour), meta: {}, created_at: "", job }) as Agenda["interviews"][number];
const task = (due_on: string, title = "Send thank-you") =>
  ({ id: title, application_id: "j1", title, due_on, done_at: null, created_at: "", updated_at: "", job }) as Agenda["tasks"][number];

describe("buildDigest", () => {
  it("returns null when nothing needs you", () => {
    expect(run()).toBeNull();
    expect(run({ interviews: [interview(5)], tasks: [task(ymd(9))] })).toBeNull();
  });

  it("includes an interview inside the lead window, with its day and time", () => {
    const d = run({ interviews: [interview(1)] })!;
    expect(d.items).toHaveLength(1);
    expect(d.items[0].text).toMatch(/^Interview: Panel round · Tidewater, tomorrow at 2:00\s?pm$/i);
    expect(d.items[0].href).toBe("/dashboard/applications/j1");
  });

  it("skips interviews that have already started", () => {
    expect(run({ interviews: [interview(0, 8)] })).toBeNull();
  });

  it("lists overdue tasks first and says how late", () => {
    const d = run({ tasks: [task(ymd(1), "B"), task(ymd(-2), "A")] })!;
    expect(d.items.map((i) => i.text)).toEqual(["Task: A (Tidewater), 2 days overdue", "Task: B (Tidewater), tomorrow"]);
    expect(d.subject).toBe("2 things for your job search, 1 overdue");
  });

  it("includes deadlines only while they are still ahead", () => {
    const d = run({ deadlines: [{ date: ymd(1), job }, { date: ymd(-1), job }] })!;
    expect(d.items).toHaveLength(1);
    expect(d.items[0].text).toContain("Application due: Tidewater");
  });

  it("includes pending offers near their decision date, not decided ones", () => {
    const offer = (status: string, decide_by: string) => ({ id: status, company: "Tidewater", status, decide_by }) as unknown as Offer;
    expect(run({}, { offers: [offer("pending", ymd(1))] })!.items[0].text).toBe("Decide on the offer from Tidewater, tomorrow");
    expect(run({}, { offers: [offer("accepted", ymd(1)), offer("pending", ymd(6))] })).toBeNull();
  });

  it("includes contact follow-ups unless switched off", () => {
    const contact = { id: "c1", name: "Jordan Lee", company: "Kite", relationship: "recruiter", follow_up_on: ymd(-1), archived: false, cadence_days: null } as unknown as Contact;
    expect(run({}, { contacts: [contact] })!.items[0].text).toContain("Follow up with Jordan Lee (Kite)");
    expect(run({}, { contacts: [contact], prefs: { lead_days: 2, include_followups: false } })).toBeNull();
  });

  it("gives each day its own title and a plain-text body", () => {
    const d = run({ tasks: [task(ymd(0))] })!;
    expect(d.title).toMatch(/^Your day · /);
    expect(d.text).toBe("Task: Send thank-you (Tidewater), today");
    expect(d.subject).toBe("1 thing for your job search");
  });
});
