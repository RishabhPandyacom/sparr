#!/usr/bin/env node
/**
 * End-to-end check of Phase 6 (network, offers, insights) against
 * scripts/harness.sh: follow-ups and logging, the outreach composer, people on
 * a job, offer comparison, insights and the Today cards, plus axe and
 * phone-width passes. Exits non-zero on the first failure. Restart the
 * harness first: the mock keeps earlier runs' data.
 *
 *   node scripts/check-phase6.mjs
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
const people = () => page.getByRole("navigation", { name: "People" }).getByRole("button");
const chip = (name) => page.getByRole("group", { name: "Filter people" }).getByRole("button", { name: new RegExp(`^${name}`) });

try {
  await check("log in", async () => {
    await page.goto(`${BASE}/login`);
    await page.fill("#email", "demo@sparr.test");
    await page.fill("#password", "demo-password");
    await Promise.all([page.waitForURL(/\/dashboard/), page.click("button[type=submit]")]);
  });

  await check("network: people, warmth and who is due", async () => {
    await page.goto(`${BASE}/dashboard/network`);
    await hydrated();
    expect((await people().count()) === 5, `expected 5 people, got ${await people().count()}`);
    await page.getByRole("heading", { name: "Priya Raman" }).or(page.locator("#contact-name")).first().waitFor();
    await chip("Due").click();
    const due = await people().allInnerTexts();
    expect(due.length === 4, `expected 4 due, got ${due.length}: ${due.join(" | ")}`);
    expect(due[0].includes("Jordan Lee") && due[1].includes("Dr Helen Moss"), `most overdue first, got ${due.join(" | ")}`);
    expect(!due.some((t) => t.includes("Mia Chen")), "Mia has a future follow-up date");
  });

  await check("network: logging a conversation resets the follow-up", async () => {
    await people().filter({ hasText: "Jordan Lee" }).click();
    expect((await page.inputValue("#contact-name")) === "Jordan Lee", "Jordan not selected");
    await page.getByText(/Not contacted yet/).waitFor();
    await page.fill("#touch-summary", "Asked about the pricing team on LinkedIn.");
    await page.getByRole("button", { name: "Log it" }).click();
    await page.getByRole("region", { name: "History" }).getByText("Asked about the pricing team").waitFor();
    await page.getByText(/30-day cadence|No reply logged 30 days/).waitFor();
    await chip("Due").click();
    await chip("Due").click();
    expect((await people().count()) === 3, `expected 3 due after logging, got ${await people().count()}`);
  });

  await check("network: composer fills what it knows and logs the send", async () => {
    await chip("Everyone").click();
    await people().filter({ hasText: "Sam Okafor" }).click();
    await page.getByRole("button", { name: "Write", exact: true }).click();
    const body = await page.inputValue("#draft-body");
    expect(body.startsWith("Hi Sam"), `draft starts: ${body.slice(0, 30)}`);
    expect(/\[[^\]]+\]/.test(body), "draft has no [prompts]");
    await page.getByRole("radio", { name: /Ask for a referral/ }).click();
    await page.selectOption("#draft-job", id(44));
    expect((await page.inputValue("#draft-subject")) === "Risk Analyst at Meridian Bank", `subject ${await page.inputValue("#draft-subject")}`);
    await page.getByText(/prompts? left to fill in/).waitFor();
    await page.getByRole("button", { name: "Log as sent" }).click();
    await page.getByRole("region", { name: "History" }).getByText(/Ask for a referral: Risk Analyst at Meridian Bank/).waitFor();
  });

  await check("network: add, edit, archive and delete a contact", async () => {
    await page.getByRole("button", { name: "Add a contact" }).click();
    await page.fill("#nc-name", "Alex Rivera");
    await page.fill("#nc-company", "Northwind Labs");
    await page.selectOption("#nc-relationship", "recruiter");
    await page.getByRole("button", { name: "Add contact" }).click();
    await page.waitForFunction(() => document.querySelector("#contact-name")?.value === "Alex Rivera");
    await page.fill("#c-title", "Talent Partner");
    await page.locator("#c-title").press("Enter");
    await page.waitForTimeout(500);
    await page.goto(`${BASE}/dashboard/network`);
    await hydrated();
    await people().filter({ hasText: "Alex Rivera" }).click();
    expect((await page.inputValue("#c-title")) === "Talent Partner", "role not saved");
    await page.getByRole("button", { name: "Archive contact" }).click();
    await chip("Archived").waitFor();
    expect(!(await people().filter({ hasText: "Alex Rivera" }).count()), "archived contact still listed");
    await chip("Archived").click();
    await people().filter({ hasText: "Alex Rivera" }).click();
    await page.getByRole("button", { name: "Delete contact" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
    await page.waitForTimeout(500);
    await page.goto(`${BASE}/dashboard/network`);
    await hydrated();
    expect((await people().count()) === 5, `expected 5 people after delete, got ${await people().count()}`);
  });

  await check("job page: people panel links, writes and unlinks", async () => {
    await page.goto(`${BASE}/dashboard/applications/${id(44)}`);
    await hydrated();
    const panel = page.getByRole("region", { name: "People" });
    await panel.getByText("Priya Raman").waitFor();
    await panel.getByText("Sam Okafor").waitFor();
    await page.selectOption("#people-pick", { label: "Dr Helen Moss · University of Sydney" });
    await page.selectOption("#people-role", "other");
    await panel.getByRole("button", { name: "Add", exact: true }).click();
    await panel.getByText("Dr Helen Moss").waitFor();
    await page.reload();
    await hydrated();
    expect((await panel.getByRole("link", { name: /Dr Helen Moss/ }).count()) === 1, "link not persisted");
    await panel.getByRole("button", { name: "Remove Dr Helen Moss from this job" }).click();
    await page.waitForTimeout(400);
    await page.reload();
    await hydrated();
    expect(!(await panel.getByRole("link", { name: /Dr Helen Moss/ }).count()), "unlink not persisted");
    await panel.getByRole("button", { name: "Write to Priya Raman" }).click();
    expect((await page.inputValue("#draft-subject")) === "Risk Analyst at Meridian Bank", "referrer gets the referral draft");
    await page.keyboard.press("Escape");
  });

  await check("offers: add one for a job, fill it in, compare", async () => {
    await page.goto(`${BASE}/dashboard/offers`);
    await hydrated();
    await page.getByRole("columnheader", { name: /Tidewater Co\./ }).waitFor();
    await page.getByRole("button", { name: "Add offer" }).first().click();
    await page.selectOption("#ao-job", id(44));
    await page.getByRole("dialog").getByRole("button", { name: "Add offer" }).click();
    await page.getByRole("dialog").getByRole("heading", { name: "Meridian Bank offer" }).waitFor();
    await page.fill("#eo-base_salary", "98,000");
    await page.fill("#eo-bonus", "6000");
    await page.fill("#eo-benefits_value", "11270");
    await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
    await page.getByText(/Meridian Bank is worth \$\d[\d,]* a year more than Tidewater Co\./).waitFor();
    const ranks = await page.getByTitle("Rank on your weights").allInnerTexts();
    expect(ranks.length === 2, `expected 2 ranked offers, got ${ranks.length}`);
  });

  await check("offers: ratings and weights change the outcome", async () => {
    const meridian = page.getByRole("radiogroup", { name: "Growth for Meridian Bank" });
    await meridian.getByRole("radio", { name: "5 of 5" }).click();
    await page.getByRole("radiogroup", { name: "Team & manager for Meridian Bank" }).getByRole("radio", { name: "5 of 5" }).click();
    await page.waitForTimeout(500);
    await page.reload();
    await hydrated();
    expect((await meridian.getByRole("radio", { name: "5 of 5" }).getAttribute("aria-checked")) === "true", "rating not saved");
    await page.getByText(/Meridian Bank leads on your weights/).waitFor();
    // Weight only flexibility and location: Tidewater (remote, rated 5 on both) should lead.
    for (const k of ["pay", "growth", "team", "mission", "stability"]) await page.fill(`#w-${k}`, "0");
    await page.getByText(/Tidewater Co\. leads on your weights/).waitFor();
    await page.getByRole("button", { name: "Reset" }).click();
    await page.getByText(/Meridian Bank leads on your weights/).waitFor();
  });

  await check("job page: adding the offer moved the job to Offer", async () => {
    await page.goto(`${BASE}/dashboard/applications/${id(44)}`);
    await hydrated();
    await page.getByRole("region", { name: "Offer" }).getByText("Per year").waitFor();
    await page.getByText(/Moved from Interviewing to Offer/).first().waitFor();
  });

  await check("insights: review, funnel, sources", async () => {
    await page.goto(`${BASE}/dashboard/insights`);
    await hydrated();
    await page.getByText(/^Weekly review ·/).waitFor();
    const funnel = page.getByRole("region", { name: "Your funnel" });
    const text = await funnel.innerText();
    expect(/Saved\s*8/.test(text), `funnel: ${text.replace(/\s+/g, " ")}`);
    expect(/Offer\s*2/.test(text), `two offers expected in funnel: ${text.replace(/\s+/g, " ")}`);
    await page.getByRole("region", { name: "Where interviews come from" }).getByRole("rowheader", { name: "Referral" }).waitFor();
    await page.getByRole("button", { name: "Copy" }).click();
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    expect(clip.startsWith("Weekly review,") && clip.includes("Next week"), `clipboard: ${clip.slice(0, 60)}`);
    expect(!/\bAI\b/.test(await page.locator("main").innerText()), "page says AI");
  });

  await check("Today: keep in touch and this week", async () => {
    await page.goto(`${BASE}/dashboard`);
    await hydrated();
    const keep = page.getByRole("region", { name: "Keep in touch" });
    await keep.getByText("Dr Helen Moss").waitFor();
    expect(!(await keep.getByText("Jordan Lee").count()), "Jordan was followed up and should not be due");
    await page.getByRole("region", { name: "This week" }).getByText(/^Next:/).waitFor();
  });

  await check("⌘K reaches network, offers and insights", async () => {
    for (const [q, path] of [["network", "/dashboard/network"], ["offers", "/dashboard/offers"], ["insights", "/dashboard/insights"]]) {
      await page.goto(`${BASE}/dashboard`);
      await hydrated();
      await page.keyboard.press("Control+k");
      await page.keyboard.type(q);
      await page.waitForTimeout(200);
      await page.keyboard.press("Enter");
      await page.waitForURL(`${BASE}${path}`);
    }
  });

  const axeSrc = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
  const routes = ["/dashboard/network", `/dashboard/network?id=${id(70)}`, "/dashboard/offers", "/dashboard/insights", "/dashboard", `/dashboard/applications/${id(44)}`];
  await check("axe: no violations", async () => {
    for (const r of routes) {
      await page.goto(BASE + r);
      await hydrated();
      await page.evaluate(axeSrc);
      const v = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations);
      expect(!v.length, `${r}: ${v.map((x) => `${x.id} (${x.nodes.length}) ${x.nodes[0]?.target}`).join("; ")}`);
    }
  });

  await check("axe: dialogs", async () => {
    await page.goto(`${BASE}/dashboard/network?id=${id(70)}`);
    await hydrated();
    await page.getByRole("button", { name: "Write", exact: true }).click();
    await page.getByRole("dialog").waitFor();
    await page.waitForTimeout(600); // let the open animation finish before measuring contrast
    await page.evaluate(axeSrc);
    let v = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations);
    expect(!v.length, `composer: ${v.map((x) => `${x.id} ${x.nodes[0]?.target}`).join("; ")}`);
    await page.goto(`${BASE}/dashboard/offers?edit=${id(80)}`);
    await hydrated();
    await page.getByRole("dialog").waitFor();
    await page.waitForTimeout(600);
    await page.evaluate(axeSrc);
    v = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations);
    expect(!v.length, `offer editor: ${v.map((x) => `${x.id} ${x.nodes[0]?.target}`).join("; ")}`);
  });

  await check("phone width: no horizontal overflow", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const r of routes) {
      await page.goto(BASE + r);
      await hydrated();
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over <= 1, `${r} overflows by ${over}px`);
    }
    // On a phone the list shows first; picking someone opens their page.
    await page.goto(`${BASE}/dashboard/network`);
    await hydrated();
    expect(!(await page.locator("#contact-name").isVisible()), "phone should start on the list");
    await people().filter({ hasText: "Sam Okafor" }).click();
    await page.locator("#contact-name").waitFor();
    await page.getByRole("button", { name: "← All people" }).click();
    await people().first().waitFor();
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  const real = errors.filter((e) => !/Failed to load resource: the server responded with a status of 404/.test(e));
  await check("no console errors", async () => expect(!real.length, real.join("\n")));
} catch (e) {
  console.error(`FAIL ${step}: ${e.message.split("\n")[0]}`);
  await page.screenshot({ path: "/tmp/check-phase6-failure.png", fullPage: true }).catch(() => {});
  await b.close();
  process.exit(1);
}
await b.close();
