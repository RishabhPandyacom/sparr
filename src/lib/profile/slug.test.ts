import { describe, expect, it } from "vitest";
import { linkProblem, parseSkills, slugProblem, slugify } from "./slug";

describe("slugify", () => {
  it("makes a clean address from a name", () => {
    expect(slugify("Maya Okafor")).toBe("maya-okafor");
    expect(slugify("  José  Núñez-O'Neil ")).toBe("jose-nunez-o-neil");
    expect(slugify("!!!")).toBe("");
    expect(slugify("x".repeat(60)).length).toBe(40);
  });
});

describe("slugProblem", () => {
  it("accepts good addresses and explains bad ones", () => {
    expect(slugProblem("maya-okafor")).toBeNull();
    expect(slugProblem("")).toMatch(/Choose/);
    expect(slugProblem("ab")).toMatch(/3/);
    expect(slugProblem("-maya")).toMatch(/lowercase/);
    expect(slugProblem("Maya")).toMatch(/lowercase/);
    expect(slugProblem("admin")).toMatch(/reserved/);
  });
});

describe("parseSkills", () => {
  it("splits, trims and de-duplicates ignoring case", () => {
    expect(parseSkills("SQL, Python; sql\n Tableau ,,")).toEqual(["SQL", "Python", "Tableau"]);
    expect(parseSkills(Array.from({ length: 30 }, (_, i) => `s${i}`).join(",")).length).toBe(20);
  });
});

describe("linkProblem", () => {
  it("only allows web links", () => {
    expect(linkProblem("https://github.com/maya")).toBeNull();
    expect(linkProblem("javascript:alert(1)")).not.toBeNull();
    expect(linkProblem("github.com/maya")).not.toBeNull();
  });
});
