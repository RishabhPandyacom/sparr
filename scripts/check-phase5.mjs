#!/usr/bin/env node
/**
 * End-to-end check of Phase 5 (interview lab) against scripts/harness.sh:
 * the story bank, the practice room (typed and spoken, with Chromium's fake
 * microphone), plus axe and phone-width passes. Exits non-zero on the first
 * failure. Restart the harness first: the mock keeps earlier runs' data.
 *
 *   node scripts/check-phase5.mjs
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = "http://localhost:3100";
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-AU", reducedMotion: "reduce" });
await ctx.grantPermissions(["microphone"], { origin: BASE });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));

let step = "";
const check = async (name, fn) => {
  step = name;
  await fn();
  console.log(`ok  ${name}`);
};
const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const hydrated = () => page.waitForFunction(() => document.readyState === "complete").then(() => page.waitForTimeout(400));

const ANSWER =
  "When I was working part-time at a café during my second year, our weekend roster kept clashing with uni timetables. " +
  "My task was to stop the last-minute shift swaps. I built a shared availability sheet, I asked each of the 12 staff to update it by Thursday, " +
  "and I checked it every Friday before publishing the roster. I also set up a swap rule so changes went through me. " +
  "As a result, last-minute swaps fell from about six a week to one within a month, and the manager kept the system after I left. " +
  "I learned that a simple process people actually use beats a clever one they ignore.";

try {
  await check("log in", async () => {
    await page.goto(`${BASE}/login`);
    await page.fill("#email", "demo@sparr.test");
    await page.fill("#password", "demo-password");
    await Promise.all([page.waitForURL(/\/dashboard/), page.click("button[type=submit]")]);
  });

  await check("story bank: coverage, list and checklist", async () => {
    await page.goto(`${BASE}/dashboard/stories`);
    await hydrated();
    await page.getByRole("heading", { name: "What your stories cover" }).waitFor();
    const stories = page.getByRole("navigation", { name: "Stories" }).getByRole("button");
    expect((await stories.count()) === 3, `expected 3 stories, got ${await stories.count()}`);
    await page.getByText(/to fill in/).first().waitFor();
    await page.getByText(/Checklist · \d+%/).waitFor();
  });

  await check("story bank: edits autosave, tags toggle, filter works", async () => {
    await page.fill("#story-title", "Café roster fix");
    await page.getByText("Saved", { exact: true }).waitFor({ timeout: 5000 });
    const before = await page.getByRole("checkbox", { name: /^Leadership/ }).getAttribute("aria-checked");
    await page.getByRole("checkbox", { name: /^Leadership/ }).click();
    await page.getByText("Saved", { exact: true }).waitFor({ timeout: 5000 });
    expect((await page.getByRole("checkbox", { name: /^Leadership/ }).getAttribute("aria-checked")) !== before, "tag did not toggle");
    await page.reload();
    await hydrated();
    expect(await page.getByRole("navigation", { name: "Stories" }).getByText("Café roster fix").isVisible(), "title not persisted");
    await page.getByRole("list", { name: "Filter by competency" }).getByRole("button", { name: /conflict/i }).click();
    const shown = await page.getByRole("navigation", { name: "Stories" }).getByRole("button").count();
    expect(shown === 1, `conflict filter shows ${shown}`);
  });

  await check("story bank: drafts from the résumé, and ?new=1", async () => {
    await page.goto(`${BASE}/dashboard/stories`);
    await hydrated();
    const draftBtn = page.getByRole("button", { name: "Draft from my résumé" }).first();
    if (await draftBtn.count()) {
      await draftBtn.click();
      await page.getByRole("dialog").waitFor();
      const before = await page.getByRole("navigation", { name: "Stories" }).getByRole("button").count();
      await page.getByRole("dialog").getByRole("button", { name: /^Add \d/ }).click();
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      const after = await page.getByRole("navigation", { name: "Stories" }).getByRole("button").count();
      expect(after > before, "no drafts added");
      const action = await page.locator("#story-action").inputValue();
      expect(/^I /.test(action) && action.includes("["), `draft action: ${action}`);
    }
    const n = await page.getByRole("navigation", { name: "Stories" }).getByRole("button").count();
    await page.goto(`${BASE}/dashboard/stories?new=1`);
    await hydrated();
    await page.waitForFunction((n) => document.querySelectorAll("nav[aria-label=Stories] button").length === n + 1, n, { timeout: 5000 });
    expect((await page.locator("#story-title").inputValue()) === "Untitled story", "new story not selected");
  });

  await check("practice: a story opens its competency with notes", async () => {
    await page.goto(`${BASE}/dashboard/practice?story=${id(60)}`);
    await hydrated();
    await page.locator("#question-h").waitFor();
    expect((await page.locator("#practice-story").inputValue()) === id(60), "story not preselected");
    await page.getByRole("button", { name: "Problem solving", pressed: true }).waitFor();
  });

  let firstQuestion = "";
  await check("practice: typed answer gets scored, saved and a follow-up", async () => {
    firstQuestion = await page.locator("#question-h").innerText();
    await page.fill("#answer-text", ANSWER);
    await page.getByRole("button", { name: "Get feedback" }).click();
    await page.locator("#feedback-h").waitFor();
    await page.getByText("Saved to your history").waitFor({ timeout: 5000 });
    const band = await page.locator("#feedback-h").innerText();
    expect(/Strong|Good/.test(band), `band for a full STAR answer: ${band}`);
    await page.getByText("What they'd likely ask next").waitFor();
    const answers = page.getByRole("region", { name: "Your answers to this question" }).getByRole("listitem");
    expect((await answers.count()) >= 1, "history empty");
    await page.getByRole("button", { name: "Answer the follow-up" }).click();
    await page.waitForFunction((q) => document.querySelector("#question-h")?.textContent !== q, firstQuestion);
    await page.getByText("Follow-up", { exact: true }).first().waitFor();
  });

  await check("practice: a weak answer scores low and names the gap", async () => {
    await page.getByRole("button", { name: "Another question" }).click();
    await page.fill("#answer-text", "We basically just worked on it together as a team and um it went fine in the end I think, so yeah.");
    await page.getByRole("button", { name: "Get feedback" }).click();
    await page.locator("#feedback-h").waitFor();
    const band = await page.locator("#feedback-h").innerText();
    expect(/Needs work|Developing/.test(band), `weak answer band: ${band}`);
  });

  await check("practice: spoken answer records, replays and measures delivery", async () => {
    await page.getByRole("button", { name: "Try this question again" }).click();
    await page.getByRole("radio", { name: "Speak" }).click();
    await page.getByRole("button", { name: "Start recording" }).click();
    await page.getByText("Recording…").waitFor({ timeout: 5000 });
    await page.waitForTimeout(6500);
    await page.getByRole("button", { name: "Stop recording" }).click();
    await page.locator("audio").waitFor({ timeout: 5000 });
    await page.getByText("Longest pause").waitFor();
    await page.fill("#answer-transcript", ANSWER);
    await page.getByRole("button", { name: "Get feedback" }).click();
    await page.getByText("Saved to your history").waitFor({ timeout: 5000 });
    await page.getByText(/Spoken ·/).first().waitFor();
  });

  await check("practice: a job's questions come from its posting", async () => {
    await page.goto(`${BASE}/dashboard/practice?job=${id(40)}`);
    await hydrated();
    await page.getByRole("tab", { name: "A job", selected: true }).waitFor();
    const n = await page.getByRole("list", { name: "Questions" }).getByRole("listitem").count();
    expect(n >= 5, `job questions: ${n}`);
  });

  // The demo user starts with the free allowance used up; reset it through the mock's REST API.
  const resetAllowance = async () => {
    const tok = await (await fetch("http://127.0.0.1:54321/auth/v1/token?grant_type=password", {
      method: "POST", headers: { "content-type": "application/json", apikey: "mock" },
      body: JSON.stringify({ email: "demo@sparr.test", password: "demo-password" }),
    })).json();
    const r = await fetch(`http://127.0.0.1:54321/rest/v1/usage_credits?user_id=eq.${tok.user.id}`, {
      method: "PATCH", headers: { "content-type": "application/json", apikey: "mock", authorization: `Bearer ${tok.access_token}` },
      body: JSON.stringify({ interviews_used: 0 }),
    });
    expect(r.ok, `reset allowance: ${r.status}`);
  };
  const start = async (mode, topic) => {
    await page.goto(`${BASE}/dashboard/interviews/new`);
    await hydrated();
    await page.getByRole("button", { name: mode }).click();
    await page.fill("#topic", topic);
    await Promise.all([page.waitForURL(/\/interviews\/[^/]+\/(chat|mcq)/, { timeout: 15000 }), page.getByRole("button", { name: "Start interview" }).click()]);
    await hydrated();
  };

  await check("job page: prep pack matches the posting and links into practice", async () => {
    await page.goto(`${BASE}/dashboard/applications/${id(40)}`);
    await hydrated();
    const panel = page.getByRole("region", { name: "Interview prep" });
    await panel.waitFor();
    const items = panel.locator("ol > li");
    expect((await items.count()) >= 4, `prep items: ${await items.count()}`);
    await panel.getByText(/the posting mentions/).first().waitFor();
    const second = items.nth(1);
    const question = (await second.locator("p").first().innerText()).trim();
    await Promise.all([page.waitForURL(/\/dashboard\/practice\?job=/), second.getByRole("link", { name: /^Practise:/ }).click()]);
    await hydrated();
    expect((await page.locator("#question-h").innerText()).trim() === question, "practice opened a different question");
    await page.getByRole("tab", { name: "A job", selected: true }).waitFor();
  });

  const resultPages = [];
  await check("mock interview: bank questions, a follow-up on a thin answer, rubric results", async () => {
    await resetAllowance();
    await start(/Behavioral chat/, "Data analyst");
    const bubbles = page.locator(".rounded-2xl.rounded-tl-sm").filter({ hasText: /\w/ });
    const first = await bubbles.first().innerText();
    expect(/5-question practice interview on Data analyst/.test(first), `opener: ${first}`);
    const send = async (text) => {
      const n = await bubbles.count();
      await page.getByPlaceholder(/Type your answer/).fill(text);
      await page.getByRole("button", { name: "Send answer" }).click();
      await page.waitForFunction(
        (n) => [...document.querySelectorAll(".rounded-2xl.rounded-tl-sm")].filter((e) => e.textContent.trim()).length > n || [...document.querySelectorAll("button")].some((b) => /See my results|Finish/.test(b.textContent ?? "")),
        n,
        { timeout: 10000 },
      );
    };
    await send("I like data.");
    const probe = await bubbles.last().innerText();
    expect(/pick up|deeper|Before we move on|follow-up/i.test(probe), `expected a follow-up: ${probe}`);
    for (let i = 0; i < 4; i++) await send(ANSWER);
    await Promise.all([page.waitForURL(/\/results/, { timeout: 15000 }), page.getByRole("button", { name: /Finish/ }).click()]);
    await hydrated();
    resultPages.push(new URL(page.url()).pathname);
    await page.getByText(/out of 100/).first().waitFor();
    await page.getByRole("heading", { name: "Question by question" }).waitFor();
    await page.getByText("Follow-up", { exact: true }).first().waitFor();
    await page.getByRole("heading", { name: "What went well" }).waitFor();
    const body = await page.locator("main").innerText();
    expect(!/\bAI\b|LLM|Mock feedback/.test(body), "results mention AI/LLM/mock");
  });

  await check("MCQ round: topic bank, explanations on results", async () => {
    await start(/MCQ round/, "SQL");
    const groups = page.getByRole("radiogroup");
    const n = await groups.count();
    expect(n === 5, `mcq questions: ${n}`);
    const prompts = await page.locator("p.font-medium").allInnerTexts();
    expect(!prompts.some((p) => p.includes("[SQL]")), "canned prompt");
    for (let i = 0; i < n; i++) await groups.nth(i).getByRole("radio").first().click();
    await Promise.all([page.waitForURL(/\/results/, { timeout: 15000 }), page.getByRole("button", { name: "Submit answers" }).click()]);
    await hydrated();
    resultPages.push(new URL(page.url()).pathname);
    await page.getByRole("heading", { name: "Answers" }).waitFor();
    await page.getByText(/of 5 correct/).waitFor();
    const explained = await page.locator("ol li p.text-fg-3").count();
    expect(explained === 5, `explanations: ${explained}`);
  });

  const setCode = (code) =>
    page.evaluate((code) => {
      const ed = window.monaco.editor.getEditors()[0];
      ed.setValue(code);
    }, code);
  const startCoding = async (topic) => {
    await page.goto(`${BASE}/dashboard/interviews/new`);
    await hydrated();
    await page.getByRole("button", { name: /Coding challenge/ }).click();
    await page.fill("#topic", topic);
    await Promise.all([page.waitForURL(/\/coding$/, { timeout: 15000 }), page.getByRole("button", { name: "Start interview" }).click()]);
    await hydrated();
    await page.waitForFunction(() => window.monaco?.editor?.getEditors?.().length > 0, null, { timeout: 20000 });
    await page.waitForTimeout(800); // let the React wrapper subscribe to editor changes
  };

  await check("coding: JavaScript runs in a worker, examples then hidden tests", async () => {
    await resetAllowance();
    await startCoding("stacks");
    await page.getByRole("heading", { name: "Valid Parentheses" }).waitFor();
    await setCode("function isValid(s) {\n  return true;\n}\n");
    await page.getByRole("button", { name: "Run examples" }).click();
    await page.getByText("1 / 2 passed").waitFor({ timeout: 10000 });
    await setCode("function isValid(s) {\n  while (true) {}\n}\n");
    await page.getByRole("button", { name: "Run examples" }).click();
    await page.getByText(/Stopped after 4 seconds/).waitFor({ timeout: 10000 });
    await setCode("function isValid(s) {\n  console.log('checking', s);\n  return true;\n}\n");
    await page.getByRole("button", { name: "Run examples" }).click();
    await page.getByText("1 / 2 passed").waitFor({ timeout: 10000 });
    await page.getByRole("tab", { name: /Console \(2\)/ }).click();
    await page.getByText('checking ()[]{}').waitFor();
  });

  await check("coding: Python runs in the browser via Pyodide", async () => {
    await page.getByRole("radio", { name: "Python" }).click();
    await setCode("def is_valid(s):\n    st, p = [], {')': '(', ']': '[', '}': '{'}\n    for c in s:\n        if c in '([{':\n            st.append(c)\n        elif not st or st.pop() != p[c]:\n            return False\n    return not st\n");
    await page.waitForFunction(() => !document.body.innerText.includes("Loading Python"), null, { timeout: 60000 });
    await page.getByRole("button", { name: "Run examples" }).click();
    await page.getByText("2 / 2 passed").waitFor({ timeout: 60000 });
  });

  await check("coding: submit grades every test and reviews the approach", async () => {
    await page.getByRole("radio", { name: "JavaScript" }).click();
    await setCode("// Push openers; every closer must match the top of the stack.\nfunction isValid(s) {\n  const pairs = { ')': '(', ']': '[', '}': '{' };\n  const stack = [];\n  for (const c of s) {\n    if ('([{'.includes(c)) stack.push(c);\n    else if (stack.pop() !== pairs[c]) return false;\n  }\n  return stack.length === 0;\n}\n");
    await Promise.all([page.waitForURL(/\/results/, { timeout: 20000 }), page.getByRole("button", { name: "Submit" }).click()]);
    await hydrated();
    resultPages.push(new URL(page.url()).pathname);
    await page.getByText("10 / 10").waitFor();
    await page.getByText(/Passed all 7 tests/).first().waitFor();
    await page.getByRole("heading", { name: "What worked" }).waitFor();
  });

  const axeSrc = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
  const routes = ["/dashboard/stories", "/dashboard/practice", `/dashboard/practice?job=${id(40)}`, `/dashboard/applications/${id(40)}`, "/dashboard/interviews/new", ...resultPages];
  await check("axe: no violations", async () => {
    for (const r of routes) {
      await page.goto(BASE + r);
      await hydrated();
      if (r === "/dashboard/practice") {
        await page.fill("#answer-text", ANSWER);
        await page.getByRole("button", { name: "Get feedback" }).click();
        await page.locator("#feedback-h").waitFor();
      }
      await page.evaluate(axeSrc);
      const v = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations);
      expect(!v.length, `${r}: ${v.map((x) => `${x.id} (${x.nodes.length}) ${x.nodes[0]?.target}`).join("; ")}`);
    }
  });

  await check("phone width: no horizontal overflow", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const r of routes) {
      await page.goto(BASE + r);
      await hydrated();
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over <= 1, `${r} overflows by ${over}px`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  const real = errors.filter((e) => !/Failed to load resource: the server responded with a status of 404/.test(e));
  await check("no console errors", async () => expect(!real.length, real.join("\n")));
} catch (e) {
  console.error(`FAIL ${step}: ${e.message.split("\n")[0]}`);
  await page.screenshot({ path: "/tmp/check-phase5-failure.png", fullPage: true }).catch(() => {});
  await b.close();
  process.exit(1);
}
await b.close();
