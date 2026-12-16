#!/usr/bin/env node
/**
 * End-to-end check of Phase 4 against scripts/harness.sh: the public /tools
 * pages (signed out), tailoring a résumé for a job, a cover letter drafted
 * from a résumé, the in-app salary negotiator, plus axe and phone-width
 * passes. Exits non-zero on the first failure. Restart the harness first.
 *
 *   node scripts/check-phase4.mjs
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = "http://localhost:3100";
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-AU", reducedMotion: "reduce" });
await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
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
const TOOL_ROUTES = ["/tools", "/tools/ats-resume-checker", "/tools/job-description-keyword-finder", "/tools/salary-calculator", "/tools/cover-letter-generator"];

try {
  await check("tools hub lists four tools and is linked from the header", async () => {
    await page.goto(`${BASE}/`);
    await hydrated();
    await page.getByRole("link", { name: "Free tools" }).first().click();
    await page.waitForURL(`${BASE}/tools`);
    expect((await page.getByRole("heading", { level: 2 }).count()) >= 4, "tool cards");
  });

  await check("ATS checker: sample résumé is parsed and scored", async () => {
    await page.goto(`${BASE}/tools/ats-resume-checker`);
    await hydrated();
    await page.getByRole("button", { name: "Try a sample" }).click();
    await page.getByRole("heading", { name: "Can a screening system read it?" }).waitFor();
    await page.getByText("Found jordan.lee@example.com.").waitFor();
    await page.getByRole("heading", { name: "Job keywords" }).waitFor();
    const html = await page.content();
    expect(html.includes("FAQPage") && html.includes("BreadcrumbList"), "structured data missing");
  });

  await check("keyword finder: ranks terms and reads the posting", async () => {
    await page.goto(`${BASE}/tools/job-description-keyword-finder`);
    await hydrated();
    await page.getByRole("button", { name: "Try a sample" }).click();
    await page.getByRole("heading", { name: "Keywords, by weight" }).waitFor();
    await page.getByRole("heading", { name: "Missing from your résumé" }).waitFor();
    expect((await page.locator("#kw-results li").count()) > 5, "few keywords");
  });

  await check("cover letter generator: quotes highlights, marks prompts", async () => {
    await page.goto(`${BASE}/tools/cover-letter-generator`);
    await hydrated();
    await page.getByRole("button", { name: "Try a sample" }).click();
    await page.getByRole("heading", { name: "Your draft" }).waitFor();
    const text = await page.locator("#cl-results .whitespace-pre-wrap").innerText();
    expect(text.startsWith("Dear Hiring Manager"), "opening");
    expect(/rewrote a manual Excel stock report in SQL|built a Power BI dashboard/.test(text), `no highlight quoted:\n${text}`);
    expect((await page.locator("#cl-results mark").count()) >= 1, "prompts not highlighted");
    expect(!/\bAI\b/.test(text), "says AI");
  });

  await check("salary calculator (public): live range, tones change the script", async () => {
    await page.goto(`${BASE}/tools/salary-calculator`);
    await hydrated();
    await page.fill("#st-role", "Data Analyst");
    await page.fill("#st-location", "Melbourne");
    await page.getByText("Suggested ask").waitFor({ timeout: 8000 });
    const before = await page.locator("#salary-script ~ p, section[aria-labelledby=salary-script] p").first().innerText();
    await page.getByRole("radio", { name: "Assertive" }).click();
    await page.waitForFunction((b) => {
      const p = document.querySelector("section[aria-labelledby=salary-script] p");
      return p && p.textContent !== b;
    }, before, { timeout: 8000 });
  });

  await check("sitemap lists the tools", async () => {
    const xml = await (await page.request.get(`${BASE}/sitemap.xml`)).text();
    expect(xml.includes("/tools/ats-resume-checker") && xml.includes("/tools/salary-calculator"), "sitemap");
  });

  await check("log in", async () => {
    await page.goto(`${BASE}/login`);
    await page.fill("#email", "demo@sparr.test");
    await page.fill("#password", "demo-password");
    await Promise.all([page.waitForURL(/\/dashboard/), page.click("button[type=submit]")]);
  });

  let tailoredUrl = "";
  await check("tailor: a copy is made for the job and opens in the studio", async () => {
    await page.goto(`${BASE}/dashboard/applications/${id(40)}`);
    await hydrated();
    await page.getByRole("button", { name: "Tailor a copy" }).click();
    await page.getByRole("heading", { name: "Tailor a résumé for this job" }).waitFor();
    const chips = page.getByRole("group", { name: "Add skills you actually have" }).getByRole("checkbox");
    expect((await chips.count()) > 0, "no skill suggestions");
    expect((await page.getByRole("group", { name: "Add skills you actually have" }).locator("[aria-checked=true]").count()) === 0, "a skill was pre-ticked");
    await Promise.all([page.waitForURL(/\/edit\?job=.*tailored=1/, { timeout: 15000 }), page.getByRole("button", { name: "Create tailored copy" }).click()]);
    tailoredUrl = page.url();
    await hydrated();
    await page.getByText("Tailored copy for").waitFor();
    await page.getByRole("link", { name: /Back to the job/ }).waitFor();
  });

  await check("tailor: the job now links the tailored résumé", async () => {
    await page.goto(`${BASE}/dashboard/applications/${id(40)}`);
    await hydrated();
    await page.getByText("Data Analyst · Northwind Labs").first().waitFor();
    const resumeId = tailoredUrl.match(/resumes\/([^/]+)\/edit/)[1];
    expect((await page.locator(`a[href*="/dashboard/resumes/${resumeId}/edit"]`).count()) > 0, "tailored résumé not linked");
  });

  await check("cover letter: drafted from the résumé, prompts flagged", async () => {
    await page.goto(`${BASE}/dashboard/cover-letters/new?job=${id(44)}`);
    await hydrated();
    await Promise.all([page.waitForURL(/\/cover-letters\/[^/]+\/edit/, { timeout: 15000 }), page.getByRole("button", { name: "Draft cover letter" }).click()]);
    await hydrated();
    const text = await page.locator("textarea[aria-label='Cover letter']").inputValue();
    expect(text.startsWith("Dear Hiring Manager"), "opening");
    expect(text.includes("Risk Analyst role at Meridian Bank"), `role/company:\n${text}`);
    expect(!/mock|\bAI\b/i.test(text), "mentions mock/AI");
    await page.getByText(/prompts? left/).waitFor();
    await page.getByRole("button", { name: "Next prompt" }).click();
    const sel = await page.evaluate(() => {
      const t = document.querySelector("textarea[aria-label='Cover letter']");
      return t.value.slice(t.selectionStart, t.selectionEnd);
    });
    expect(sel.startsWith("[") && sel.endsWith("]"), `selection: ${sel}`);
  });

  await check("salary negotiator (in app) uses the engine", async () => {
    await page.goto(`${BASE}/dashboard/salary-negotiator`);
    await hydrated();
    await page.fill("#st-role", "Software Engineer");
    await page.fill("#st-location", "Sydney");
    await page.getByText("Suggested ask").waitFor({ timeout: 8000 });
    await page.getByText("How we got here").waitFor();
  });

  const axeSrc = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
  const appRoutes = ["/dashboard/salary-negotiator", `/dashboard/applications/${id(40)}`, "/dashboard/cover-letters/new"];
  await check("axe: no violations on tools and Phase 4 app routes", async () => {
    for (const r of [...TOOL_ROUTES, ...appRoutes]) {
      await page.goto(BASE + r);
      await hydrated();
      if (r === "/tools/ats-resume-checker") await page.getByRole("button", { name: "Try a sample" }).click();
      if (r === "/tools/cover-letter-generator") await page.getByRole("button", { name: "Try a sample" }).click();
      await page.evaluate(axeSrc);
      const v = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations);
      expect(!v.length, `${r}: ${v.map((x) => `${x.id} (${x.nodes.length}) ${x.nodes[0]?.target}`).join("; ")}`);
    }
  });

  await check("phone width: no horizontal overflow", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const r of [...TOOL_ROUTES, ...appRoutes]) {
      await page.goto(BASE + r);
      await hydrated();
      if (r === "/tools/ats-resume-checker") await page.getByRole("button", { name: "Try a sample" }).click();
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over <= 1, `${r} overflows by ${over}px`);
    }
  });

  const real = errors.filter((e) => !/Failed to load resource: the server responded with a status of 404/.test(e));
  await check("no console errors", async () => expect(!real.length, real.join("\n")));
} catch (e) {
  console.error(`FAIL ${step}: ${e.message.split("\n")[0]}`);
  await page.screenshot({ path: "/tmp/check-phase4-failure.png", fullPage: true }).catch(() => {});
  await b.close();
  process.exit(1);
}
await b.close();
