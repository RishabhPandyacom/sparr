import { describe, expect, it } from "vitest";
import { checkAts } from "./check";

const GOOD = `Maya Okafor
maya@example.com | 0400 000 000 | Sydney, NSW

Experience
Data Analyst Intern, Kite Analytics
Jan 2024 – Present
- Built a Tableau dashboard used by 6 team leads each week
- Automated a 6-hour weekly report with SQL and Python, cutting it to 40 minutes
- Analysed churn across 23,000 customers and presented findings to the product team

Research Assistant, University of Sydney
Mar 2023 – Dec 2023
- Cleaned and modelled survey data for a published study on commuting
- Wrote reproducible analysis notebooks in R

Education
Bachelor of Commerce (Business Analytics), University of Sydney
2021 – 2024

Skills
SQL, Python, Tableau, Excel, A/B testing, Statistics, R
`;

describe("checkAts", () => {
  it("passes a clean single-column résumé and reports what it read", () => {
    const r = checkAts(GOOD);
    const status = Object.fromEntries(r.checks.map((c) => [c.id, c.status]));
    expect(status.email).toBe("pass");
    expect(status.experience).toBe("pass");
    expect(status.education).toBe("pass");
    expect(status.skills).toBe("pass");
    expect(status.dates).toBe("pass");
    expect(status.columns).toBe("pass");
    expect(r.extracted.email).toBe("maya@example.com");
    expect(r.extracted.entries).toBeGreaterThanOrEqual(2);
    expect(r.readability).toBeGreaterThanOrEqual(85);
    expect(r.keywords).toBeNull();
  });

  it("flags missing contact details, columns and icon glyphs", () => {
    const messy = `Maya Okafor\n\uE001 Sydney\t\t\tSkills\nExperience    Analyst    2024\nSales    Retail    2022\nTeam player\t\tHard worker\n★★★ ✦ ✦`;
    const r = checkAts(messy);
    const status = Object.fromEntries(r.checks.map((c) => [c.id, c.status]));
    expect(status.email).toBe("fail");
    expect(status.columns).toBe("warn");
    expect(status.characters).toBe("warn");
    expect(r.readability).toBeLessThan(70);
  });

  it("matches keywords when a posting is given", () => {
    const r = checkAts(GOOD, "We need SQL, Tableau and Looker. Strong SQL and stakeholder management required.");
    expect(r.keywords?.matched.map((k) => k.term)).toContain("sql");
    expect(r.keywords?.missing.map((k) => k.term)).toContain("looker");
  });
});
