/**
 * Grading for the coding round. Correctness comes from running the tests in
 * the browser (see runner.ts); this file compares outputs, and reads the code
 * for the things a reviewer would mention: an approach slower than the
 * problem needs, leftover debug output, an unexplained long solution.
 *
 * The score is out of 10: up to 7 for tests passed, and up to 3 for the
 * review, which is only awarded once at least one test passes.
 */
import { fnName, starterFor, type Compare, type Json, type Language, type Problem } from "./problems";

export function canonical(v: Json | undefined): string {
  return JSON.stringify(v === undefined ? null : v);
}

export function matches(actual: Json | undefined, expected: Json, mode: Compare): boolean {
  if (mode === "sorted" && Array.isArray(actual) && Array.isArray(expected)) {
    const sort = (a: Json[]) => [...a].map((x) => canonical(x)).sort();
    return canonical(sort(actual)) === canonical(sort(expected));
  }
  return canonical(actual) === canonical(expected);
}

/** How a returned value reads in feedback; null usually means a missing return. */
export function describe(v: Json | undefined): string {
  return v === null || v === undefined ? "nothing (is there a return?)" : canonical(v);
}

export type Outcome = { index: number; passed: boolean; actual?: Json; error?: string; ms?: number };

/** Strips strings and comments so keywords inside them don't count. */
function codeOnly(code: string, lang: Language): string {
  if (lang === "python") {
    return code
      .replace(/("""|''')[\s\S]*?\1/g, '""')
      .replace(/(["'])(?:\\.|(?!\1).)*\1/g, '""')
      .replace(/#.*$/gm, "");
  }
  return code
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "")
    .replace(/(["'`])(?:\\.|(?!\1)[\s\S])*?\1/g, '""');
}

/** Deepest nesting of loops (and loop-like calls such as .includes). */
export function loopDepth(code: string, lang: Language): number {
  const src = codeOnly(code, lang);
  if (lang === "python") {
    const stack: number[] = [];
    let max = 0;
    for (const line of src.split("\n")) {
      if (!line.trim()) continue;
      const indent = line.length - line.trimStart().length;
      while (stack.length && indent <= stack[stack.length - 1]) stack.pop();
      const loops = /^\s*(for|while)\b/.test(line) ? 1 : 0;
      // `x in list` or .index() inside a loop is a hidden inner loop; `in dict/set` isn't, but we can't tell, so only count .index/.count.
      const inner = (line.match(/\.(index|count)\(/g) ?? []).length + (/\bfor\b.+\bin\b/.test(line.replace(/^\s*for\b/, "")) ? 1 : 0);
      max = Math.max(max, stack.length + loops + (inner ? 1 : 0));
      if (loops) stack.push(indent);
    }
    return max;
  }
  // JavaScript: track braces opened by loops.
  let depth = 0;
  let max = 0;
  const loopBraces: number[] = [];
  let pendingLoop = false;
  // A method on a string literal ("([{".includes(c)) is constant time, so it's matched and skipped.
  const tokens = src.match(/""\.\w+\s*\(|\bfor\b|\bwhile\b|\.(?:forEach|map|filter|reduce|some|every|find|findIndex|indexOf|includes|lastIndexOf)\s*\(|[{}]/g) ?? [];
  for (const tok of tokens) {
    if (tok.startsWith('""')) continue;
    if (tok === "{") {
      depth += 1;
      if (pendingLoop) {
        loopBraces.push(depth);
        pendingLoop = false;
      }
    } else if (tok === "}") {
      if (loopBraces[loopBraces.length - 1] === depth) loopBraces.pop();
      depth -= 1;
    } else {
      max = Math.max(max, loopBraces.length + 1);
      if (tok === "for" || tok === "while" || /forEach|map|filter|reduce|some|every|find/.test(tok)) pendingLoop = true;
    }
  }
  return max;
}

const ORDER = ["O(1)", "O(log n)", "O(n)", "O(n log n)", "O(n²)"] as const;

export function estimateComplexity(code: string, lang: Language): (typeof ORDER)[number] {
  const depth = loopDepth(code, lang);
  const src = codeOnly(code, lang);
  const sorts = lang === "python" ? /\bsorted\(|\.sort\(/.test(src) : /\.sort\(/.test(src);
  const halves = /\bmid\b|>>\s*1|\/\/\s*2|\/\s*2\b/.test(src);
  if (depth >= 2) return "O(n²)";
  if (sorts) return "O(n log n)";
  if (depth === 1) return halves && /while/.test(src) ? "O(log n)" : "O(n)";
  return halves ? "O(log n)" : "O(1)";
}

export type CodeReview = { score: number; passed: number; total: number; complexity: string; strengths: string[]; issues: string[]; summary: string };

export function reviewSubmission(problem: Problem, code: string, lang: Language, outcomes: Outcome[], shown = 2): CodeReview {
  const total = problem.tests.length;
  const passed = outcomes.filter((o) => o.passed).length;
  const src = codeOnly(code, lang);
  const strengths: string[] = [];
  const issues: string[] = [];
  const complexity = estimateComplexity(code, lang);
  const untouched = code.trim() === starterFor(problem, lang).trim();
  const lines = code.split("\n").filter((l) => l.trim()).length;
  const commented = lang === "python" ? /#|"""/.test(code) : /\/\/|\/\*/.test(code.replace(/\/\*\*[\s\S]*?\*\//, ""));

  let quality = 0;
  if (untouched) {
    issues.push("The starter code hasn't been changed yet.");
  } else if (passed > 0) {
    quality = 3;
    if (passed === total) strengths.push(`Passes all ${total} tests, including the hidden edge cases.`);
    else strengths.push(`Passes ${passed} of ${total} tests.`);

    const slower = ORDER.indexOf(complexity) > ORDER.indexOf(problem.target);
    if (slower) {
      quality -= 1.5;
      issues.push(`This looks like ${complexity}; it can be done in ${problem.target}. ${problem.hint}`);
    } else {
      strengths.push(`The approach looks like ${complexity}, which is what this problem needs.`);
    }
    const debug = lang === "python" ? /\bprint\(/.test(src) : /console\.(log|debug|info)\(/.test(src);
    if (debug) {
      quality -= 0.5;
      issues.push("Remove debugging output before you submit; in an interview, say what you'd log instead.");
    }
    if (commented) strengths.push("A comment explains the idea, which helps a reviewer follow it.");
    else if (lines > 12) {
      quality -= 0.5;
      issues.push("A one-line comment on the core idea would make a longer solution easier to review.");
    }
    if (lines <= 12 && !slower) strengths.push("Short and direct.");
  }

  const failing = outcomes.filter((o) => !o.passed);
  for (const o of failing.slice(0, 3)) {
    const tc = problem.tests[o.index];
    const call = `${fnName(problem, lang)}(${tc.args.map((a) => canonical(a)).join(", ")})`;
    const label = o.index < shown ? "Example" : "Hidden test";
    issues.push(
      o.error
        ? `${label} ${o.index + 1}: ${call} raised ${o.error}`
        : `${label} ${o.index + 1}: ${call} returned ${describe(o.actual)}, expected ${canonical(tc.expected)}`,
    );
  }
  if (failing.length > 3) issues.push(`${failing.length - 3} more tests failed.`);

  const correctness = total ? (passed / total) * 7 : 0;
  const score = Math.max(0, Math.round((correctness + Math.max(0, quality)) * 2) / 2);
  const summary =
    passed === total
      ? `Passed all ${total} tests. Estimated time complexity: ${complexity} (target ${problem.target}).`
      : passed === 0
        ? `Passed none of the ${total} tests yet. ${untouched ? "Start by writing the function body." : "Run the examples and compare your output with the expected values."}`
        : `Passed ${passed} of ${total} tests. Check the failing cases below: edge cases such as empty input are the usual culprits.`;
  return { score, passed, total, complexity, strengths, issues, summary };
}
