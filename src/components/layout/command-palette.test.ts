import { describe, expect, it } from "vitest";
import { scoreCommand } from "./command-palette";
import { createActions, isActive, navItems } from "@/lib/nav";

describe("command palette matching", () => {
  it("matches every command on an empty query", () => {
    for (const c of [...navItems, ...createActions]) expect(scoreCommand(c, "")).toBeGreaterThan(0);
  });

  it("ranks a title prefix above a keyword hit", () => {
    const resumes = navItems.find((n) => n.href === "/dashboard/resumes")!;
    const plan = navItems.find((n) => n.href === "/dashboard/career-plan")!;
    expect(scoreCommand(resumes, "res")).toBe(3);
    expect(scoreCommand(plan, "readiness")).toBe(1);
  });

  it("ignores accents, so 'resume' finds 'Résumés'", () => {
    const resumes = navItems.find((n) => n.href === "/dashboard/resumes")!;
    expect(scoreCommand(resumes, "resume")).toBe(3);
  });

  it("requires every token to match", () => {
    const tracker = navItems.find((n) => n.href === "/dashboard/applications")!;
    expect(scoreCommand(tracker, "kanban pipeline")).toBeGreaterThan(0);
    expect(scoreCommand(tracker, "kanban salary")).toBe(0);
  });
});

describe("nav", () => {
  it("has unique destinations", () => {
    const hrefs = navItems.map((n) => n.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("marks Today active only on the exact path, others on nested paths", () => {
    expect(isActive("/dashboard", "/dashboard")).toBe(true);
    expect(isActive("/dashboard", "/dashboard/resumes")).toBe(false);
    expect(isActive("/dashboard/resumes", "/dashboard/resumes/abc/edit")).toBe(true);
    expect(isActive("/dashboard/resumes", "/dashboard/resumes-old")).toBe(false);
  });
});
