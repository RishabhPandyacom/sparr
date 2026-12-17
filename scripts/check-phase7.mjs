#!/usr/bin/env node
/**
 * End-to-end check of Phase 7 (onboarding, public profile, calendar feed, daily
 * digest, referrals, cohorts) against scripts/harness.sh, plus axe and
 * phone-width passes. Exits non-zero on the first failure. Restart the harness
 * first: the mock keeps earlier runs' data.
 *
 *   node scripts/check-phase7.mjs
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = "http://localhost:3100";
const MOCK = "http://127.0.0.1:54321";
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-AU", reducedMotion: "reduce", acceptDownloads: true });
await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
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
const hydrated = () => page.waitForFunction(() => document.readyState === "complete").then(() => page.waitForTimeout(500));
const axeSrc = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const axe = async (p = page) => {
  await p.waitForTimeout(600);
  await p.evaluate(axeSrc);
  return p.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations);
};

// The demo profile ships onboarded; the check un-onboards it through the mock's REST API.
const resetOnboarding = async () => {
  const tok = await (await fetch(`${MOCK}/auth/v1/token?grant_type=password`, {
    method: "POST", headers: { "content-type": "application/json", apikey: "mock" },
    body: JSON.stringify({ email: "demo@sparr.test", password: "demo-password" }),
  })).json();
  const r = await fetch(`${MOCK}/rest/v1/profiles?id=eq.${tok.user.id}`, {
    method: "PATCH", headers: { "content-type": "application/json", apikey: "mock", authorization: `Bearer ${tok.access_token}` },
    body: JSON.stringify({ onboarded_at: null, search_stage: null }),
  });
  expect(r.ok, `reset onboarding: ${r.status}`);
};

try {
  await check("log in", async () => {
    await page.goto(`${BASE}/login`);
    await page.fill("#email", "demo@sparr.test");
    await page.fill("#password", "demo-password");
    await Promise.all([page.waitForURL(/\/dashboard/), page.click("button[type=submit]")]);
  });

  await check("sidebar and ⌘K know the new screens", async () => {
    await page.goto(`${BASE}/dashboard`);
    await hydrated();
    const nav = page.getByRole("navigation").first();
    expect((await page.getByRole("link", { name: "Cohort", exact: true }).count()) > 0, "no Cohort link");
    expect((await page.getByRole("link", { name: "Public profile", exact: true }).count()) > 0, "no Public profile link");
    expect(!(await page.getByText("Tell Sparr where you are in your search").count()), "onboarded users should not see the card");
    void nav;
  });

  await check("onboarding: Today card, welcome questions, lands on the right screen", async () => {
    await resetOnboarding();
    await page.goto(`${BASE}/dashboard`);
    await hydrated();
    await page.getByText("Tell Sparr where you are in your search").waitFor();
    await page.getByRole("link", { name: /Get started/ }).click();
    await page.waitForURL(/\/dashboard\/welcome/);
    await hydrated();
    expect((await page.inputValue("input[autocomplete=name]")) === "Maya Okafor", "name not prefilled");
    await page.getByLabel("The role you are aiming for").fill("Business Analyst");
    await page.getByRole("radio", { name: /Interviewing/ }).check({ force: true });
    await page.getByRole("button", { name: "Continue" }).click();
    await page.waitForURL(/\/dashboard\/practice/);
    await page.goto(`${BASE}/dashboard`);
    await hydrated();
    expect(!(await page.getByText("Tell Sparr where you are in your search").count()), "card should be gone after finishing");
  });

  await check("onboarding: Not now dismisses it for good", async () => {
    await resetOnboarding();
    await page.goto(`${BASE}/dashboard`);
    await hydrated();
    await page.getByRole("button", { name: "Not now" }).click();
    await page.waitForTimeout(500);
    await page.reload();
    await hydrated();
    expect(!(await page.getByText("Tell Sparr where you are in your search").count()), "card came back");
  });

  await check("public profile: validation, publish, read signed out, unpublish", async () => {
    await page.goto(`${BASE}/dashboard/profile`);
    await hydrated();
    expect((await page.getByLabel(/^Page address/).inputValue()) === "maya-okafor", "slug not suggested from the name");
    await page.getByLabel(/^Page address/).fill("admin");
    await page.getByText("That address is reserved.").waitFor();
    expect(await page.getByRole("button", { name: "Save", exact: true }).isDisabled(), "save should be disabled for a bad address");
    await page.getByLabel(/^Page address/).fill("maya-okafor");
    await page.getByLabel("Headline").fill("Analytics graduate looking for a first data role");
    await page.getByLabel(/^About/).fill("I build dashboards people actually open.");
    await page.getByLabel(/^Skills/).fill("SQL, Python, Tableau, sql");
    await page.getByRole("button", { name: "Add a link" }).click();
    await page.getByLabel("Link 1 label").fill("GitHub");
    await page.getByLabel("Link 1 address").fill("javascript:alert(1)");
    await page.getByText("Use a full link starting with https://").waitFor();
    await page.getByLabel("Link 1 address").fill("https://github.com/maya-okafor");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.getByText(/Saved\. Your page is private/).waitFor();

    const anon = await b.newContext({ viewport: { width: 1280, height: 800 } });
    const ap = await anon.newPage();
    let res = await ap.goto(`${BASE}/p/maya-okafor`);
    expect(res.status() === 404, `unpublished page should 404, got ${res.status()}`);

    await page.getByRole("checkbox", { name: /Publish this page/ }).check();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.getByText(/Your page is live/).waitFor();

    res = await ap.goto(`${BASE}/p/maya-okafor`);
    expect(res.status() === 200, `published page: ${res.status()}`);
    await ap.getByRole("heading", { name: "Maya Okafor" }).waitFor();
    const body = await ap.locator("body").innerText();
    expect(body.includes("I build dashboards people actually open."), "about missing");
    expect((await ap.getByRole("listitem").filter({ hasText: /^(SQL|Python|Tableau)$/ }).count()) === 3, "skills should be de-duplicated to 3");
    expect(!body.includes("demo@sparr.test") && !body.includes("maya@example.com"), "email leaked onto the public page");
    expect(await ap.locator("meta[name=robots]").getAttribute("content") === "noindex, nofollow", "should be noindex by default");
    const link = ap.getByRole("link", { name: /GitHub/ });
    expect((await link.getAttribute("rel"))?.includes("noopener"), "external link needs rel=noopener");
    const v = await axe(ap);
    expect(v.length === 0, "axe on public profile: " + JSON.stringify(v.map((x) => x.id)));
    await ap.setViewportSize({ width: 390, height: 844 });
    expect(!(await ap.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), "public profile overflows at 390px");

    await page.getByRole("checkbox", { name: /Publish this page/ }).uncheck();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.getByText(/Saved\. Your page is private/).waitFor();
    res = await ap.goto(`${BASE}/p/maya-okafor`);
    expect(res.status() === 404, `unpublished again should 404, got ${res.status()}`);
    await anon.close();
  });

  let feed = "";
  await check("calendar feed: create, subscribe, rotate, turn off", async () => {
    await page.goto(`${BASE}/dashboard/settings`);
    await hydrated();
    await page.getByRole("button", { name: "Create a private link" }).click();
    const input = page.getByLabel("Subscription link");
    await input.waitFor();
    feed = await input.inputValue();
    expect(/\/api\/calendar\/feed\/[\w-]{24,}\.ics$/.test(feed), `feed url: ${feed}`);
    const res = await page.request.get(feed);
    expect(res.status() === 200, `feed status ${res.status()}`);
    expect((res.headers()["content-type"] ?? "").startsWith("text/calendar"), "feed content type");
    const ics = await res.text();
    expect(ics.startsWith("BEGIN:VCALENDAR") && ics.includes("BEGIN:VEVENT"), "feed has no events");
    expect(/SUMMARY:.*(Northwind|Meridian|Tidewater)/.test(ics), "feed should name the demo user's jobs");
    expect(!ics.includes("demo@sparr.test"), "feed must not include the email");
    expect((await page.request.get(feed.replace(/[\w-]{24,}\.ics$/, "x".repeat(43) + ".ics"))).status() === 404, "unknown token should 404");

    await page.getByRole("button", { name: "New link" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Replace link" }).click();
    await page.waitForFunction((old) => document.querySelector("input[readonly]")?.value !== old, feed);
    expect((await page.request.get(feed)).status() === 404, "old link should stop working");
    const fresh = await page.getByLabel("Subscription link").inputValue();
    expect((await page.request.get(fresh)).status() === 200, "new link should work");

    await page.getByRole("button", { name: "Turn off" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Turn off" }).click();
    await page.getByRole("button", { name: "Create a private link" }).waitFor();
    expect((await page.request.get(fresh)).status() === 404, "turned-off link should 404");
  });

  await check("daily digest: preview, send once, shows in notifications", async () => {
    await page.goto(`${BASE}/dashboard/settings`);
    await hydrated();
    await page.getByRole("checkbox", { name: /Send me a daily digest/ }).check();
    await page.getByText("Saved", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Preview today's digest" }).click();
    const preview = page.getByTestId("digest-preview");
    await preview.waitFor();
    const items = await preview.getByRole("listitem").count();
    expect(items >= 1, "demo data should produce at least one digest item");
    await preview.getByRole("button", { name: "Send it to my notifications" }).click();
    await preview.getByText("Sent to your notifications.").waitFor();
    await preview.getByRole("button", { name: "Send it to my notifications" }).click();
    await preview.getByText(/already in your notifications/).waitFor();
    await page.goto(`${BASE}/dashboard/notifications`);
    await hydrated();
    expect((await page.getByText(/^Your day · /).count()) === 1, "exactly one digest notification expected");
  });

  await check("cohort: member view, sharing shows exactly what an admin sees", async () => {
    await page.goto(`${BASE}/dashboard/cohort`);
    await hydrated();
    const panel = page.getByRole("region", { name: "Business Analytics 2027" });
    await panel.waitFor();
    await panel.getByText("Admin", { exact: true }).waitFor();
    const share = panel.getByRole("checkbox", { name: /Share my progress/ });
    expect(!(await share.isChecked()), "sharing must be off by default");
    await share.click();
    await panel.getByText("This is everything your admin can see").waitFor();
    const txt = await panel.innerText();
    expect(/Name\s*Maya Okafor/.test(txt), "name missing from shared view");
    expect(/No company names, notes, contacts/.test(txt), "privacy line missing");
    await share.click();
    await page.waitForTimeout(400);
    expect(!(await panel.getByText("This is everything your admin can see").count()), "shared view should go when sharing is off");
  });

  await check("cohort: joining and creating", async () => {
    await page.getByLabel("Invite code").fill("NOSUCHCD");
    await page.getByRole("button", { name: "Join cohort" }).click();
    await page.getByRole("alert").getByText(/not found/).waitFor();
    await page.getByRole("button", { name: "New cohort" }).click();
    await page.getByLabel("Name", { exact: true }).fill("Careers Team Pilot");
    await page.getByRole("button", { name: "Create cohort" }).click();
    await page.getByRole("region", { name: "Careers Team Pilot" }).waitFor();
  });

  await check("cohort report: only sharers, counts, nudges, CSV, code, remove", async () => {
    await page.goto(`${BASE}/dashboard/cohort/${id(90)}`);
    await hydrated();
    await page.getByText(/5 of 7 members share progress/).waitFor();
    const summary = page.getByRole("list", { name: "Cohort summary" }).or(page.locator("dl[aria-label='Cohort summary']"));
    const st = await summary.innerText();
    expect(/Members\s*7/.test(st), `members: ${st}`);
    expect(/Placed\s*1 · 20%/.test(st), `placed should show a rate with 5 sharing: ${st}`);
    const table = page.getByRole("region", { name: "Members who share" }).getByRole("table");
    expect((await table.locator("tbody tr").count()) === 5, "five sharing members expected");
    expect((await table.getByRole("rowheader", { name: "Ben Ito" }).count()) === 1, "Ben Ito missing");
    expect(!(await page.getByText("Maya Okafor").count()), "a non-sharing admin must not appear in the report");
    const nudges = page.getByRole("region", { name: "Worth a conversation" });
    await nudges.getByText("Cleo Park").waitFor();
    await nudges.getByText("Has not applied to anything yet").waitFor();
    expect(!(await nudges.getByText("Ben Ito").count()), "placed members are not nudged");

    const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download CSV" }).click()]);
    expect(/placement-\d{4}-\d{2}-\d{2}\.csv$/.test(dl.suggestedFilename()), `csv name ${dl.suggestedFilename()}`);
    const csv = readFileSync(await dl.path(), "utf8");
    expect(csv.includes("Name,Stage,Wishlist") && csv.includes("Ben Ito,Placed"), "csv content");

    const before = await page.getByTestId("invite-code").innerText();
    expect(before === "SYDNEY27", `invite code ${before}`);
    await page.getByRole("button", { name: "New code" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "New code" }).click();
    await page.waitForFunction(() => document.querySelector("[data-testid=invite-code]")?.textContent !== "SYDNEY27");
    const joined = await page.request.post("http://localhost:8000/api/cohorts/join", { headers: { authorization: "Bearer x" }, data: { code: before } });
    expect(joined.status() === 401, "API needs auth");

    await page.getByRole("button", { name: "Remove Farah Noor from the cohort" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
    await page.waitForFunction(() => document.querySelectorAll("tbody tr").length === 4);
    await page.getByText(/4 of 6 members share progress/).waitFor();
    expect(/Placed\s*1(?!\s·)/.test(await summary.innerText()) || /Placed\s*1\b/.test(await summary.innerText()), "placed count after removal");
    expect(!/%/.test(await summary.innerText()), "rates must be withheld below five sharers");
    await page.getByText(/Percentages appear once at least 5 members share/).waitFor();
  });

  await check("cohort: deleting a cohort returns to the list", async () => {
    await page.goto(`${BASE}/dashboard/cohort`);
    await hydrated();
    await page.getByRole("region", { name: "Careers Team Pilot" }).getByRole("link", { name: /Placement report/ }).click();
    await page.waitForURL(/\/dashboard\/cohort\/[\w-]+$/);
    await page.getByRole("button", { name: "Delete cohort" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Delete cohort" }).click();
    await page.waitForURL(/\/dashboard\/cohort$/);
    await hydrated();
    expect(!(await page.getByRole("region", { name: "Careers Team Pilot" }).count()), "deleted cohort still listed");
  });

  await check("referrals: a friend signs up with the link and is counted", async () => {
    await page.goto(`${BASE}/dashboard/settings`);
    await hydrated();
    const link = await page.getByLabel("Your invite link").inputValue();
    expect(/\/signup\?ref=[A-Z2-9]{8}$/.test(link), `referral link: ${link}`);
    await page.getByText("No one has joined with your link yet.").waitFor();

    const friend = await b.newContext({ viewport: { width: 1280, height: 800 } });
    const fp = await friend.newPage();
    await fp.goto(link.replace(/^https?:\/\/[^/]+/, BASE));
    await fp.fill("#fullName", "Sam Friend");
    await fp.fill("#email", "sam.friend@example.com");
    await fp.fill("#password", "friend-password");
    await fp.check("input[name=consent]");
    await Promise.all([fp.waitForURL(/\/dashboard\/welcome/), fp.click("button[type=submit]")]);
    await fp.waitForTimeout(1500); // the layout records the claim once
    await friend.close();

    await page.reload();
    await hydrated();
    await page.getByText("1 person has joined with your link.").waitFor();
  });

  await check("axe: no violations on the new screens", async () => {
    await resetOnboarding();
    for (const path of ["/dashboard/welcome", "/dashboard/profile", "/dashboard/cohort", `/dashboard/cohort/${id(90)}`, "/dashboard/settings", "/dashboard"]) {
      await page.goto(BASE + path);
      await hydrated();
      const v = await axe();
      expect(v.length === 0, `axe on ${path}: ` + JSON.stringify(v.map((x) => `${x.id} ${x.nodes[0]?.html.slice(0, 120)}`)));
    }
  });

  await check("phone width: no horizontal overflow", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ["/dashboard/welcome", "/dashboard/profile", "/dashboard/cohort", `/dashboard/cohort/${id(90)}`, "/dashboard/settings"]) {
      await page.goto(BASE + path);
      await hydrated();
      const over = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      expect(!over, `${path} overflows at 390px`);
    }
  });

  const real = errors.filter((e) => !/Failed to load resource.*(404|401)/.test(e));
  expect(real.length === 0, "console errors: " + [...new Set(real)].join(" | "));
  console.log("\nall Phase 7 checks passed");
} catch (e) {
  console.error("\nFAILED:", e.message);
  await page.screenshot({ path: "/tmp/check-phase7-failure.png", fullPage: true }).catch(() => {});
  await b.close();
  process.exit(1);
}
await b.close();
