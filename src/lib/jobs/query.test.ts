import { describe, expect, it } from "vitest";
import { blankApplication } from "./model";
import { allTags, applyQuery, DEFAULT_QUERY, isFiltered, parseQuery, serializeQuery } from "./query";

const apps = [
  blankApplication({ id: "1", company: "Kite Analytics", role: "Data Analyst", status: "applied", priority: 3, tags: ["grad", "data"], deadline: "2027-02-01", updated_at: "2027-01-03", salary_max: 90000 }),
  blankApplication({ id: "2", company: "Ōtaki Health", role: "Junior Designer", status: "wishlist", work_mode: "remote", tags: ["design"], updated_at: "2027-01-05" }),
  blankApplication({ id: "3", company: "Banksia Bank", role: "Graduate Engineer", status: "interviewing", priority: 2, tags: ["grad"], deadline: "2027-01-20", updated_at: "2027-01-01", salary_min: 70000 }),
];

describe("query", () => {
  it("round-trips through the URL and drops junk", () => {
    const q = { ...DEFAULT_QUERY, view: "table" as const, q: "grad", status: ["applied" as const], tags: ["grad"], priority: 2, sort: "deadline" as const, dir: "asc" as const };
    expect(parseQuery(serializeQuery(q))).toEqual(q);
    expect(serializeQuery(DEFAULT_QUERY)).toBe("");
    expect(parseQuery("?view=nope&status=applied,bogus&priority=9&mode=moon&sort=x")).toEqual({
      ...DEFAULT_QUERY,
      status: ["applied"],
    });
  });

  it("filters by text (accent-insensitive), stage, tags, priority and mode", () => {
    const ids = (s: string) => applyQuery(apps, parseQuery(s)).map((a) => a.id);
    expect(ids("q=otaki")).toEqual(["2"]);
    expect(ids("q=grad")).toEqual(["1", "3"]);
    expect(ids("tags=grad,data")).toEqual(["1"]);
    expect(ids("priority=2")).toEqual(["1", "3"]);
    expect(ids("mode=remote")).toEqual(["2"]);
    expect(ids("status=wishlist,interviewing")).toEqual(["2", "3"]);
    expect(isFiltered(parseQuery(""))).toBe(false);
    expect(isFiltered(parseQuery("view=table&sort=company"))).toBe(false);
  });

  it("sorts with empty values last in both directions", () => {
    const ids = (s: string) => applyQuery(apps, parseQuery(s)).map((a) => a.id);
    expect(ids("")).toEqual(["2", "1", "3"]);
    expect(ids("sort=deadline")).toEqual(["3", "1", "2"]);
    expect(ids("sort=deadline&dir=desc")).toEqual(["1", "3", "2"]);
    expect(ids("sort=salary")).toEqual(["1", "3", "2"]);
    expect(ids("sort=company")).toEqual(["3", "1", "2"]);
  });

  it("lists tags by use", () => {
    expect(allTags(apps)).toEqual(["grad", "data", "design"]);
  });
});
