#!/usr/bin/env node
/**
 * Logs in through the real login form and screenshots every dashboard route.
 * Run against scripts/harness.sh. Prints console/page errors per route.
 *
 *   node scripts/screenshot-app.mjs <outDir> [--width 1440] [--only substr]
 */
import { createRequire } from "node:module";
// Playwright is installed globally in CI/cloud images; resolve it the CommonJS way.
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync } from "node:fs";

const out = process.argv[2] ?? "/tmp/sparr-shots";
const flag = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : d; };
const width = Number(flag("width", 1440));
const only = flag("only", "");
const BASE = "http://localhost:3100";
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
mkdirSync(out, { recursive: true });

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text().slice(0, 200)}`));

await page.goto(`${BASE}/login`);
await page.fill("#email", "demo@sparr.test");
await page.fill("#password", "demo-password");
await Promise.all([page.waitForURL(/\/dashboard/, { timeout: 20000 }), page.click("button[type=submit]")]);

// career plan id comes from the mock database so the route is real
const planId = await fetch("http://127.0.0.1:54321/rest/v1/career_plans?select=id")
  .then((r) => r.json())
  .then((rows) => rows[0]?.id ?? null)
  .catch(() => null);

const routes = [
  "/dashboard",
  "/dashboard/career-plan",
  ...(planId ? [`/dashboard/career-plan/${planId}/summary`, `/dashboard/career-plan/${planId}/resume`, `/dashboard/career-plan/${planId}/salary`] : []),
  "/dashboard/applications",
  "/dashboard/applications?view=table",
  "/dashboard/applications?view=calendar",
  `/dashboard/applications/${id(44)}`,
  `/dashboard/applications/${id(40)}`,
  `/dashboard/applications/${id(47)}`,
  "/dashboard/resumes",
  "/dashboard/resumes/new",
  "/dashboard/resumes/generate",
  "/dashboard/resumes/import",
  `/dashboard/resumes/${id(1)}/edit`,
  "/dashboard/cover-letters",
  "/dashboard/cover-letters/new",
  `/dashboard/cover-letters/new?job=${id(44)}`,
  `/dashboard/cover-letters/${id(10)}/edit`,
  "/dashboard/interviews",
  "/dashboard/interviews/new",
  `/dashboard/interviews/${id(20)}/results`,
  `/dashboard/interviews/${id(22)}/coding`,
  `/dashboard/interviews/${id(21)}/results`,
  "/dashboard/practice",
  `/dashboard/practice?job=${id(40)}`,
  "/dashboard/stories",
  "/dashboard/network",
  "/dashboard/offers",
  "/dashboard/insights",
  "/dashboard/welcome",
  "/dashboard/profile",
  "/dashboard/cohort",
  `/dashboard/cohort/${id(90)}`,
  "/dashboard/salary-negotiator",
  "/dashboard/job-board",
  "/dashboard/notifications",
  "/dashboard/billing",
  "/dashboard/settings",
  "/dashboard/settings/account",
].filter((r) => r.includes(only));

for (const r of routes) {
  errors.length = 0;
  const res = await page.goto(BASE + r, { waitUntil: "networkidle" }).catch((e) => ({ status: () => `ERR ${e.message}` }));
  await page.waitForTimeout(700);
  const name = r.replace(/^\/dashboard\/?/, "").replace(/[\/?=&]/g, "_").replace(/0{8}-0{4}-4000-8000-0+/g, "id") || "home";
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  console.log(`${String(res?.status?.()).padEnd(4)} ${r}${overflow ? "  [h-overflow]" : ""}${errors.length ? "\n      " + [...new Set(errors)].join("\n      ") : ""}`);
}
await b.close();
