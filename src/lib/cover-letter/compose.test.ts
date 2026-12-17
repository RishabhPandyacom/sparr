import { describe, expect, it } from "vitest";
import { makeEntry, makeSection, emptyContent, type ResumeContent } from "@/lib/resume/schema";
import { composeCoverLetter } from "./compose";

function resume(): ResumeContent {
  const c = emptyContent();
  c.basics.fullName = "Maya Okafor";
  c.sections = [
    {
      ...makeSection("experience"),
      kind: "entries",
      entries: [
        makeEntry({
          title: "Data Analyst Intern",
          subtitle: "Kite Analytics",
          current: true,
          bullets: [
            "Organised the team's weekly social events",
            "Automated a 6-hour weekly report with SQL and Python, cutting it to 40 minutes",
            "Built a Tableau dashboard used by 6 team leads each week",
          ],
        }),
      ],
    } as ResumeContent["sections"][number],
    { ...makeSection("skills"), kind: "tags", tags: ["Excel", "SQL", "Tableau", "Python"] } as ResumeContent["sections"][number],
  ];
  return c;
}

const JD = "Graduate Data Analyst. You'll write SQL every day and build Tableau dashboards for stakeholders. Python is a plus.";

describe("composeCoverLetter", () => {
  it("quotes the user's most relevant bullets and names only skills they list", () => {
    const d = composeCoverLetter({ jobDescription: JD, company: "Northwind", role: "Graduate Data Analyst", name: "Maya Okafor", resume: resume() });
    expect(d.text).toContain("the Graduate Data Analyst role at Northwind");
    expect(d.text).toContain("I'm currently a Data Analyst Intern at Kite Analytics.");
    expect(d.text).toContain("automated a 6-hour weekly report");
    expect(d.text).not.toContain("social events");
    expect(d.text).toMatch(/SQL|Tableau/);
    expect(d.text).not.toContain("Excel");
    expect(d.text).toContain("Kind regards,\nMaya Okafor");
    expect(d.prompts).toBe(1); // only "why this company"
    expect(d.text.toLowerCase()).not.toContain(" ai ");
  });

  it("works from typed highlights and leaves prompts where it knows nothing", () => {
    const d = composeCoverLetter({ jobDescription: JD, highlights: ["Built a Tableau dashboard for my student society"], skills: ["Tableau"] });
    expect(d.text).toContain("I built a Tableau dashboard for my student society.");
    expect(d.text).toContain("[Your name]");
    expect(d.text).toContain("this role");
  });

  it("reads irregular past tenses as verbs", () => {
    const d = composeCoverLetter({ jobDescription: JD, highlights: ["Rewrote a weekly SQL report in Python"] });
    expect(d.text).toContain("I rewrote a weekly SQL report in Python.");
  });

  it("prompts for evidence when there is none, and invents nothing", () => {
    const d = composeCoverLetter({ jobDescription: JD, company: "Northwind" });
    expect(d.text).toContain("[Add one specific result");
    expect(d.evidence).toEqual([]);
    expect(d.text).not.toMatch(/\d/);
  });

  it("is deterministic", () => {
    const a = composeCoverLetter({ jobDescription: JD, resume: resume() });
    const b = composeCoverLetter({ jobDescription: JD, resume: resume() });
    expect(a.text).toBe(b.text);
  });
});
