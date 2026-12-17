import { describe, expect, it } from "vitest";
import { estimateComplexity, loopDepth, matches, reviewSubmission, type Outcome } from "./grade";
import { PROBLEMS, fnName, getProblem, pickProblem, problemFromPrompt, starterFor, type Json } from "./problems";
import { REFERENCE_JS } from "./reference";

function runJs(code: string, fn: string, args: Json[]): Json {
  const f = new Function(`${code}\nreturn ${fn};`)() as (...a: Json[]) => Json;
  return f(...structuredClone(args));
}

describe("problem bank", () => {
  it("every test case agrees with a reference solution", () => {
    for (const p of PROBLEMS) {
      const ref = REFERENCE_JS[p.id];
      expect(ref, p.id).toBeTruthy();
      p.tests.forEach((tc, i) => expect(matches(runJs(ref, p.fn, tc.args), tc.expected, p.compare), `${p.id} #${i}`).toBe(true));
    }
  });

  it("is well formed", () => {
    expect(PROBLEMS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(PROBLEMS.map((p) => p.id)).size).toBe(PROBLEMS.length);
    for (const p of PROBLEMS) {
      expect(p.tests.length).toBeGreaterThanOrEqual(5);
      expect(problemFromPrompt(`${p.title}\n\n${p.prompt}`)).toBe(p);
      expect(starterFor(p, "python")).toContain(`def ${fnName(p, "python")}(`);
      expect(starterFor(p, "javascript")).toContain(`function ${p.fn}(`);
    }
    expect(fnName(getProblem("two-sum")!, "python")).toBe("two_sum");
    expect(problemFromPrompt("Given an array…", "function twoSum(nums, target) {}")!.id).toBe("two-sum");
  });

  it("picks by topic and difficulty, stably", () => {
    expect(pickProblem({ topic: "stacks", seed: "a" }).id).toBe("valid-parentheses");
    expect(pickProblem({ difficulty: "hard", seed: "a" }).level).toBe("hard");
    expect(pickProblem({ seed: "x" })).toBe(pickProblem({ seed: "x" }));
  });
});

describe("grading", () => {
  it("compares sorted when order doesn't matter", () => {
    expect(matches([1, 0], [0, 1], "sorted")).toBe(true);
    expect(matches([1, 0], [0, 1], "exact")).toBe(false);
    expect(matches(undefined, null, "exact")).toBe(true);
  });

  it("estimates nesting and complexity", () => {
    const nested = "function f(a){for(let i=0;i<a.length;i++){for(let j=i+1;j<a.length;j++){}}}";
    expect(loopDepth(nested, "javascript")).toBe(2);
    expect(estimateComplexity(nested, "javascript")).toBe("O(n²)");
    expect(estimateComplexity("function f(a){for(const x of a){ if (a.includes(x)) return x; }}", "javascript")).toBe("O(n²)");
    expect(estimateComplexity(REFERENCE_JS["two-sum"], "javascript")).toBe("O(n)");
    expect(estimateComplexity(REFERENCE_JS["valid-parentheses"], "javascript")).toBe("O(n)");
    expect(estimateComplexity(REFERENCE_JS["binary-search"], "javascript")).toBe("O(log n)");
    expect(estimateComplexity(REFERENCE_JS["merge-intervals"], "javascript")).toBe("O(n log n)");
    expect(estimateComplexity("def f(a):\n    for i in a:\n        for j in a:\n            pass\n", "python")).toBe("O(n²)");
    expect(estimateComplexity("def f(a):\n    # for x in a: for y in a\n    return sorted(a)\n", "python")).toBe("O(n log n)");
  });

  const all = (p: (typeof PROBLEMS)[number]): Outcome[] => p.tests.map((_, index) => ({ index, passed: true }));

  it("scores a clean, fast solution 10", () => {
    const p = getProblem("two-sum")!;
    const r = reviewSubmission(p, REFERENCE_JS["two-sum"], "javascript", all(p));
    expect(r.score).toBe(10);
    expect(r.passed).toBe(r.total);
    expect(r.issues).toEqual([]);
  });

  it("marks down a slow approach and names the failing tests", () => {
    const p = getProblem("two-sum")!;
    const brute = "function twoSum(nums, target) {\n  for (let i = 0; i < nums.length; i++) {\n    for (let j = i + 1; j < nums.length; j++) {\n      if (nums[i] + nums[j] === target) return [i, j];\n    }\n  }\n}";
    const r = reviewSubmission(p, brute, "javascript", all(p));
    expect(r.score).toBe(8.5);
    expect(r.issues[0]).toMatch(/O\(n²\).*O\(n\)/);

    const outcomes = all(p).map((o) => (o.index === 3 ? { ...o, passed: false, actual: [] as Json } : o));
    const r2 = reviewSubmission(p, REFERENCE_JS["two-sum"], "javascript", outcomes);
    expect(r2.passed).toBe(5);
    expect(r2.issues.some((i) => i.startsWith("Hidden test 4: twoSum([-1,-2,-3,-4,-5], -8) returned [], expected [2,4]"))).toBe(true);
  });

  it("gives nothing for untouched starter code", () => {
    const p = getProblem("fizz-buzz")!;
    const r = reviewSubmission(p, starterFor(p, "python"), "python", p.tests.map((_, index) => ({ index, passed: false })));
    expect(r.score).toBe(0);
    expect(r.issues[0]).toMatch(/hasn't been changed/);
  });
});
