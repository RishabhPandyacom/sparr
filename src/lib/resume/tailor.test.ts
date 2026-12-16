import { describe, expect, it } from "vitest";
import { emptyContent, makeEntry, makeSection, resumePlainText, type ResumeContent } from "./schema";
import { DEFAULT_TAILOR, tailorResume } from "./tailor";

const JD = `Data Analyst. You'll write SQL every day, build Tableau dashboards and run A/B testing
with the product team. Python is a plus. Strong SQL is essential; Tableau experience preferred.`;

function doc(): ResumeContent {
  const c = emptyContent("resume");
  const exp = makeSection("experience");
  const skills = makeSection("skills");
  if (exp.kind !== "entries" || skills.kind !== "tags") throw new Error("preset kinds changed");
  exp.entries = [
    makeEntry({
      title: "Analyst intern",
      subtitle: "Kite Analytics",
      startDate: "2024-01",
      bullets: ["Ran the weekly stand-up", "Organised the team offsite", "Built Tableau dashboards used by 6 leads", "Wrote SQL to automate a 6-hour report"],
    }),
  ];
  skills.tags = ["Excel", "Communication", "Python", "SQL"];
  return { ...c, basics: { ...c.basics, fullName: "Maya", title: "Analytics graduate" }, sections: [...c.sections.filter((s) => s.key !== "experience" && s.key !== "skills"), exp, skills] };
}

describe("tailorResume", () => {
  it("leads with relevant bullets and skills, keeps everything the user wrote", () => {
    const base = doc();
    const r = tailorResume(base, JD, DEFAULT_TAILOR);
    const exp = r.content.sections.find((s) => s.key === "experience");
    const skills = r.content.sections.find((s) => s.key === "skills");
    if (exp?.kind !== "entries" || skills?.kind !== "tags") throw new Error("sections missing");
    expect(exp.entries[0].bullets.slice(0, 2).every((b) => /SQL|Tableau/.test(b))).toBe(true);
    expect([...exp.entries[0].bullets].sort()).toEqual([...(doc().sections.find((s) => s.key === "experience") as { entries: { bullets: string[] }[] }).entries[0].bullets].sort());
    expect(skills.tags.slice(0, 2).sort()).toEqual(["Python", "SQL"]);
    expect(skills.tags).toHaveLength(4);
    // Reordering alone cannot change coverage: same words, same document.
    expect(r.after).toBe(r.before);
    expect(r.changes.map((c) => c.kind)).toEqual(["bullets", "skills"]);
    expect(resumePlainText(base)).toContain("Ran the weekly stand-up"); // input untouched
  });

  it("adds only the skills the user confirmed, and sets the headline when asked", () => {
    const r = tailorResume(doc(), JD, { ...DEFAULT_TAILOR, headline: "Data Analyst", addSkills: ["A/B testing", "sql", " "] });
    expect(r.content.basics.title).toBe("Data Analyst");
    const skills = r.content.sections.find((s) => s.key === "skills");
    expect(skills?.kind === "tags" && skills.tags.includes("A/B testing")).toBe(true);
    expect(skills?.kind === "tags" && skills.tags.filter((t) => t.toLowerCase() === "sql")).toHaveLength(1);
    expect(r.after).toBeGreaterThan(r.before);
    expect(r.changes.find((c) => c.kind === "added")?.text).toContain("A/B testing");
    expect(r.changes.find((c) => c.kind === "headline")?.text).toContain("Analytics graduate");
  });

  it("does nothing when everything is off", () => {
    const base = doc();
    const r = tailorResume(base, JD, { reorderBullets: false, reorderSkills: false, headline: null, addSkills: [] });
    expect(r.changes).toEqual([]);
    expect(resumePlainText(r.content)).toBe(resumePlainText(base));
  });
});
