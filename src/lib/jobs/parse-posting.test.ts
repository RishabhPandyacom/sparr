import { describe, expect, it } from "vitest";
import { parsePosting } from "./parse-posting";

const SEEK_STYLE = `Graduate Data Analyst
Kite Analytics
Location: Sydney NSW
Work type: Full time · Hybrid (3 days in office)
$80,000 – $95,000 + super

About Kite Analytics
We help retailers understand their customers.

What you'll do
- Build dashboards in Tableau and Power BI
- Write SQL to clean and join data from several sources
- Present findings to stakeholders

Applications close 14 January 2027.
Apply at https://example.com/jobs/123.`;

describe("parsePosting", () => {
  it("reads a typical labelled posting", () => {
    const p = parsePosting(SEEK_STYLE);
    expect(p.role).toBe("Graduate Data Analyst");
    expect(p.company).toBe("Kite Analytics");
    expect(p.location).toBe("Sydney NSW");
    expect(p.work_mode).toBe("hybrid");
    expect([p.salary_min, p.salary_max, p.currency]).toEqual([80000, 95000, "AUD"]);
    expect(p.deadline).toBe("2027-01-14");
    expect(p.job_url).toBe("https://example.com/jobs/123");
    expect(p.keywords).toEqual(expect.arrayContaining(["sql"]));
    expect(p.found).toEqual(["company", "role", "location", "work mode", "salary", "closing date", "link"]);
  });

  it("splits a 'Role at Company' heading", () => {
    const p = parsePosting("Junior Product Designer at Alder & Finch\nMelbourne, VIC\nFully remote considered.");
    expect(p.role).toBe("Junior Product Designer");
    expect(p.company).toBe("Alder & Finch");
    expect(p.location).toBe("Melbourne, VIC");
    expect(p.work_mode).toBe("remote");
  });

  it("finds a company from prose when there is no label", () => {
    const p = parsePosting("Northwind Labs is hiring a Data Analyst to join our growth team in London.");
    expect(p.company).toBe("Northwind Labs");
    expect(p.location).toBe("London");
  });

  it("understands k-ranges and explicit currencies", () => {
    expect(parsePosting("Salary: £35k-£40k").currency).toBe("GBP");
    const us = parsePosting("Compensation USD 120,000 to 140,000 per year");
    expect([us.salary_min, us.salary_max, us.currency]).toEqual([120000, 140000, "USD"]);
    const k = parsePosting("Pay: $85k–95k, Brisbane");
    expect([k.salary_min, k.salary_max, k.currency]).toEqual([85000, 95000, "AUD"]);
  });

  it("leaves ambiguous things empty instead of guessing", () => {
    // A bare $ with no country.
    expect(parsePosting("Salary $90,000 - $100,000").currency).toBeNull();
    // An hourly rate is not an annual salary.
    expect(parsePosting("Pay: $45 per hour").salary_min).toBeNull();
    expect(parsePosting("Rate $350/day").salary_min).toBeNull();
    // 03/04/2027 could be March or April.
    expect(parsePosting("Applications close 03/04/2027").deadline).toBeNull();
    expect(parsePosting("Applications close 23/04/2027").deadline).toBe("2027-04-23");
    // "Not remote" is not remote.
    expect(parsePosting("This is not a remote role; you'll be on-site in Perth.").work_mode).toBe("onsite");
    // Impossible dates are rejected.
    expect(parsePosting("Closing date: 31 February 2027").deadline).toBeNull();
  });

  it("reads US-style dates and ISO dates", () => {
    expect(parsePosting("Apply by March 5, 2027").deadline).toBe("2027-03-05");
    expect(parsePosting("Deadline: 2027-02-28").deadline).toBe("2027-02-28");
  });

  it("returns an empty draft for empty input", () => {
    const p = parsePosting("   ");
    expect(p.found).toEqual([]);
    expect(p.keywords).toEqual([]);
  });
});
