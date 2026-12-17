#!/usr/bin/env node
/**
 * Check of Phase 8 (launch readiness): the features and campus pages, the
 * rewritten privacy notice, every internal link in the header and footer,
 * security headers on the web app and the API, the 404 page, structured data,
 * axe and phone width. Exits non-zero on the first failure.
 *
 *   node scripts/check-phase8.mjs
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = "http://localhost:3100";
const API = "http://localhost:8000";
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-AU", reducedMotion: "reduce" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));

const check = async (name, fn) => {
  await fn();
  console.log(`ok  ${name}`);
};
const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const settle = () => page.waitForLoadState("networkidle").then(() => page.waitForTimeout(500));
const axeSrc = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const axe = async () => {
  await page.waitForTimeout(500);
  await page.evaluate(axeSrc);
  return page.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations);
};
const jsonLd = async () => (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));

try {
  await check("features: every group renders with its items and jump links work", async () => {
    const res = await page.goto(`${BASE}/features`);
    expect(res.status() === 200, `status ${res.status()}`);
    await settle();
    await page.getByRole("heading", { level: 1 }).getByText("in one place.").waitFor();
    const groups = await page.locator("main section[id] h2, section[id] h2").allInnerTexts();
    for (const g of ["Find and track", "Build your materials", "Practise", "Network and decide", "See how it is going", "Share, only if you choose"])
      expect(groups.includes(g), `missing group ${g}: ${groups.join(" | ")}`);
    const items = await page.locator("section[id] li h3").count();
    expect(items >= 20, `expected 20+ feature cards, got ${items}`);
    await page.getByRole("navigation", { name: "Feature groups" }).getByRole("link", { name: "Practise" }).click();
    await page.waitForFunction(() => location.hash === "#practise");
    const top = await page.locator("#practise").evaluate((el) => el.getBoundingClientRect().top);
    expect(top >= 0 && top < 300, `#practise should be scrolled near the top, got ${top}`);
    const ld = await jsonLd();
    expect(ld.some((d) => d["@type"] === "BreadcrumbList"), "breadcrumb structured data");
    expect(!(await page.locator("main, body").first().innerText()).match(/\bAI\b/), "features page must not say AI");
  });

  await check("campus: what admins see and never see, steps, FAQ, structured data", async () => {
    const res = await page.goto(`${BASE}/campus`);
    expect(res.status() === 200, `status ${res.status()}`);
    await settle();
    await page.getByRole("heading", { level: 1 }).getByText("with their consent.").waitFor();
    await page.getByRole("heading", { name: "What an admin sees" }).waitFor();
    await page.getByRole("heading", { name: "What an admin never sees" }).waitFor();
    await page.getByText("Notes, contacts, messages or recordings").waitFor();
    expect((await page.getByRole("list").filter({ has: page.getByText("Step 1") }).count()) >= 1, "steps list");
    const q = page.getByText("Can we see individual applications?");
    await q.click();
    await page.getByText(/Admins see counts per stage/).waitFor();
    const faq = (await jsonLd()).flatMap((d) => d["@graph"] ?? [d]).find((d) => d["@type"] === "FAQPage");
    expect(faq && faq.mainEntity.length === 7, "FAQPage should carry 7 questions");
    const cta = page.getByRole("link", { name: /Create a cohort/ }).first();
    expect((await cta.getAttribute("href")) === "/signup", "cohort CTA goes to signup");
    expect(!(await page.locator("body").innerText()).match(/\bAI\b|\d+\s?%/), "campus page: no AI, no statistics");
  });

  await check("privacy: version bumped, every sharing feature disclosed", async () => {
    await page.goto(`${BASE}/privacy`);
    await settle();
    const text = await page.locator("body").innerText();
    expect(text.includes("Version 2026-12-v2"), "version string");
    for (const t of ["Cohorts:", "Public profile:", "Calendar feed:", "Referrals:", "Information about other people", "Recordings and speech", "Cookies and your device"])
      expect(text.includes(t), `privacy notice lacks "${t}"`);
    expect(!/Only you\b/.test(text), "must not claim only you can see your data");
    await page.getByRole("navigation", { name: "On this page" }).getByRole("link", { name: "Sharing you control" }).click();
    await page.waitForFunction(() => location.hash === "#sharing");
  });

  await check("home FAQ no longer claims only you can see your data", async () => {
    await page.goto(`${BASE}/`);
    await settle();
    await page.getByText("Who can see my data?").click();
    await page.getByText(/and only the people you choose to share with/).waitFor();
  });

  await check("every internal link in the header and footer resolves", async () => {
    await page.goto(`${BASE}/`);
    await settle();
    const hrefs = await page.evaluate(() =>
      [...document.querySelectorAll("header a[href], footer a[href]")]
        .map((a) => a.getAttribute("href"))
        .filter((h) => h && h.startsWith("/")),
    );
    const paths = [...new Set(hrefs.map((h) => h.split("#")[0] || "/"))];
    expect(paths.includes("/features") && paths.includes("/campus"), `nav should link features and campus: ${paths.join(", ")}`);
    for (const p of paths) {
      const r = await page.request.get(BASE + p, { maxRedirects: 0 });
      expect(r.status() === 200 || r.status() === 307, `${p} -> ${r.status()}`);
    }
    // In-page anchors on the footer's feature links point at real ids.
    await page.goto(`${BASE}/features`);
    for (const id of ["track", "materials", "practise", "decide"]) expect((await page.locator(`#${id}`).count()) === 1, `#${id} missing on /features`);
  });

  await check("sitemap and robots list the new pages", async () => {
    const sm = await (await page.request.get(`${BASE}/sitemap.xml`)).text();
    expect(sm.includes("/features") && sm.includes("/campus") && sm.includes("/privacy"), "sitemap entries");
    expect(!sm.includes("/p/") && !sm.includes("/dashboard"), "private areas must stay out of the sitemap");
    const robots = await (await page.request.get(`${BASE}/robots.txt`)).text();
    expect(/Disallow:\s*\/dashboard/.test(robots), "robots should keep /dashboard out");
  });

  await check("security headers on the web app and the API", async () => {
    const h = (await page.request.get(`${BASE}/features`)).headers();
    expect(h["x-content-type-options"] === "nosniff", "nosniff");
    expect(h["x-frame-options"] === "DENY", "frame options");
    expect(h["referrer-policy"] === "strict-origin-when-cross-origin", "referrer policy");
    expect(/microphone=\(self\)/.test(h["permissions-policy"] ?? "") && /camera=\(\)/.test(h["permissions-policy"] ?? ""), `permissions policy: ${h["permissions-policy"]}`);
    expect(!h["x-powered-by"], "x-powered-by should be gone");
    const a = (await page.request.get(`${API}/api/health`)).headers();
    expect(a["x-content-type-options"] === "nosniff" && a["cache-control"] === "no-store" && a["referrer-policy"] === "no-referrer", `api headers: ${JSON.stringify(a)}`);
  });

  await check("404: a calm page with a way back, and the right status", async () => {
    const res = await page.goto(`${BASE}/no-such-page`);
    expect(res.status() === 404, `status ${res.status()}`);
    await page.getByRole("heading", { name: "We couldn't find that page" }).waitFor();
    await page.getByRole("link", { name: "Back to home" }).waitFor();
    expect((await page.title()).includes("Page not found"), `title ${await page.title()}`);
  });

  await check("a signed-out visit to a missing public profile is a 404, not a crash", async () => {
    const res = await page.goto(`${BASE}/p/nobody-here`);
    expect(res.status() === 404, `status ${res.status()}`);
  });

  await check("axe: no violations on the new and changed pages", async () => {
    for (const path of ["/features", "/campus", "/privacy", "/no-such-page", "/"]) {
      await page.goto(BASE + path);
      await settle();
      const v = await axe();
      expect(v.length === 0, `axe on ${path}: ` + JSON.stringify(v.map((x) => `${x.id} ${x.nodes[0]?.html.slice(0, 100)}`)));
    }
  });

  await check("phone width: no horizontal overflow", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ["/features", "/campus", "/privacy", "/no-such-page"]) {
      await page.goto(BASE + path);
      await settle();
      expect(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), `${path} overflows at 390px`);
    }
  });

  const real = errors.filter((e) => !/Failed to load resource.*(404|401)/.test(e));
  expect(real.length === 0, "console errors: " + [...new Set(real)].join(" | "));
  console.log("\nall Phase 8 checks passed");
} catch (e) {
  console.error("\nFAILED:", e.message);
  await page.screenshot({ path: "/tmp/check-phase8-failure.png", fullPage: true }).catch(() => {});
  await b.close();
  process.exit(1);
}
await b.close();
