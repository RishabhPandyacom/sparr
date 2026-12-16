#!/usr/bin/env node
/**
 * End-to-end check of the job workspace against scripts/harness.sh:
 * capture from a pasted posting, the job page (notes, tasks, rounds, stage,
 * inline edit), filters, views and saved views, ⌘K, Today, plus an axe pass
 * and a phone-width overflow check. Exits non-zero on the first failure.
 *
 *   node scripts/check-jobs.mjs
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = "http://localhost:3100";
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-AU" });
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

try {
  await check("log in", async () => {
    await page.goto(`${BASE}/login`);
    await page.fill("#email", "demo@sparr.test");
    await page.fill("#password", "demo-password");
    await Promise.all([page.waitForURL(/\/dashboard/), page.click("button[type=submit]")]);
  });

  const posting = `Junior Data Engineer
Lumen Freight

Melbourne VIC · Hybrid · $78,000 – $88,000 + super

Lumen Freight moves 40,000 parcels a day. You'll build data pipelines in Python and SQL, maintain our Airflow jobs and work with dbt.

Applications close 30 January 2027.
https://example.com/careers/lumen-data`;

  await check("capture: paste a posting, read it, save", async () => {
    await page.goto(`${BASE}/dashboard/applications`);
    await hydrated();
    await page.getByRole("button", { name: "Add job" }).click();
    await page.fill("#capture-paste", posting);
    await page.getByRole("button", { name: "Read posting" }).click();
    expect((await page.inputValue("#c-company")) === "Lumen Freight", `company: ${await page.inputValue("#c-company")}`);
    expect((await page.inputValue("#c-role")) === "Junior Data Engineer", `role: ${await page.inputValue("#c-role")}`);
    expect((await page.inputValue("#c-salary-min")) === "78000", "salary min");
    expect((await page.inputValue("#c-deadline")) === "2027-01-30", "deadline");
    expect((await page.inputValue("#c-mode")) === "hybrid", "work mode");
    await page.getByRole("button", { name: "Save job" }).click();
    await page.getByText("Added Junior Data Engineer at Lumen Freight").waitFor();
    await page.getByRole("link", { name: "Lumen Freight" }).waitFor();
  });

  await check("job page: opens from the board", async () => {
    await page.getByRole("link", { name: "Lumen Freight" }).click();
    await page.waitForURL(/\/dashboard\/applications\/[0-9a-f-]{36}$/);
    await page.getByRole("heading", { level: 1, name: "Junior Data Engineer" }).waitFor();
    await page.getByText("Keyword coverage").waitFor();
    await hydrated();
  });

  await check("job page: add a note", async () => {
    await page.fill("#note-new", "Spoke to Dana at the careers fair. Mention the Airflow project.");
    await page.getByRole("button", { name: "Add note" }).click();
    await page.getByText("Spoke to Dana at the careers fair.").waitFor();
  });

  await check("job page: add and complete a task", async () => {
    const tasks = page.getByRole("region", { name: "Tasks" });
    await tasks.getByLabel("New task").fill("Tailor résumé for Airflow");
    await tasks.getByRole("button", { name: "Add", exact: true }).click();
    const box = tasks.getByRole("checkbox", { name: /Tailor résumé for Airflow/ });
    await box.waitFor();
    await box.click();
    await page.getByText("Done: Tailor résumé for Airflow").waitFor();
  });

  await check("job page: add an interview round", async () => {
    await page.getByRole("button", { name: "Add round" }).click();
    await page.getByLabel("Round", { exact: true }).fill("Recruiter screen");
    await page.getByLabel("When", { exact: true }).fill("2027-01-12T10:30");
    await page.getByLabel("With", { exact: true }).fill("Dana");
    await page.getByRole("button", { name: "Add round" }).last().click();
    await page.getByText(/Video · with Dana/).waitFor();
    await page.getByText("Round logged: Recruiter screen").waitFor();
  });

  await check("job page: change stage, logged in history", async () => {
    await page.getByLabel("Stage", { exact: true }).selectOption("applied");
    await page.getByText("Moved from Wishlist to Applied").waitFor();
  });

  await check("job page: inline edit persists across reload", async () => {
    const loc = page.locator("#f-location");
    await loc.fill("Melbourne, VIC");
    await Promise.all([
      page.waitForResponse((r) => r.request().method() === "PATCH" && r.url().includes("/api/applications/") && r.ok()),
      loc.press("Enter"),
    ]);
    await page.reload();
    await hydrated();
    expect((await page.inputValue("#f-location")) === "Melbourne, VIC", "location not saved");
  });

  await check("workspace: search, table view and URL state", async () => {
    await page.goto(`${BASE}/dashboard/applications`);
    await hydrated();
    await page.fill("#jobs-search", "meridian");
    await page.getByText("Showing 1 of 9").waitFor();
    await page.getByRole("tab", { name: "Table" }).click();
    await page.waitForURL(/view=table/);
    expect(page.url().includes("q=meridian"), "query missing from URL");
    await page.reload();
    await hydrated();
    expect((await page.inputValue("#jobs-search")) === "meridian", "search not restored");
    expect((await page.locator("tbody tr").count()) === 1, "table rows");
  });

  await check("workspace: save a view and reapply it", async () => {
    await page.getByRole("button", { name: "Save view" }).click();
    await page.fill("#view-name", "Banks");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.getByRole("button", { name: "Banks", exact: true }).waitFor();
    await page.getByRole("button", { name: /All jobs/ }).click();
    expect((await page.locator("tbody tr").count()) === 9, "all jobs");
    await page.getByRole("button", { name: "Banks", exact: true }).click();
    expect((await page.locator("tbody tr").count()) === 1, "view reapplied");
  });

  await check("workspace: filter by stage from the menu", async () => {
    await page.getByRole("button", { name: /All jobs/ }).click();
    await page.getByRole("button", { name: /^Filter/ }).click();
    await page.getByRole("menuitemcheckbox", { name: "Offer" }).click();
    await page.keyboard.press("Escape");
    await page.getByText("Showing 1 of 9").waitFor();
  });

  await check("workspace: calendar shows rounds", async () => {
    await page.goto(`${BASE}/dashboard/applications?view=calendar`);
    await hydrated();
    await page.getByText("Northwind Labs closes").first().waitFor();
  });

  await check("⌘K finds a job", async () => {
    await page.goto(`${BASE}/dashboard`);
    await hydrated();
    await page.keyboard.press("Control+k");
    await page.keyboard.type("tidewater");
    await page.getByText("Data Analyst · Tidewater Co.").waitFor();
    await page.keyboard.press("Enter");
    await page.waitForURL(`${BASE}/dashboard/applications/${id(46)}`);
  });

  await check("Today: tasks can be completed", async () => {
    await page.goto(`${BASE}/dashboard`);
    await hydrated();
    const box = page.getByRole("checkbox", { name: /Ask Priya/ });
    await box.click();
    await page.waitForTimeout(500);
    await page.reload();
    await hydrated();
    expect((await page.getByText("Ask Priya for a LinkedIn recommendation").count()) === 0, "task still open");
  });

  await check("cover letter from a job is pre-filled", async () => {
    await page.goto(`${BASE}/dashboard/cover-letters/new?job=${id(44)}`);
    await hydrated();
    const html = await page.content();
    expect(html.includes("Meridian Bank") && html.includes("Risk Analyst"), "not pre-filled");
  });

  const axeSrc = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
  const routes = ["/dashboard", "/dashboard/applications", "/dashboard/applications?view=table", "/dashboard/applications?view=calendar", `/dashboard/applications/${id(44)}`];
  await check("axe: no violations on job routes", async () => {
    for (const r of routes) {
      await page.goto(BASE + r);
      await hydrated();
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
  });

  const real = errors.filter((e) => !/Failed to load resource: the server responded with a status of 404/.test(e));
  await check("no console errors", async () => expect(!real.length, real.join("\n")));
} catch (e) {
  console.error(`FAIL ${step}: ${e.message.split("\n")[0]}`);
  await page.screenshot({ path: "/tmp/check-jobs-failure.png", fullPage: true }).catch(() => {});
  await b.close();
  process.exit(1);
}
await b.close();
