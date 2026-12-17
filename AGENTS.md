<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# Sparr — agent handbook

A career suite for students and early-career job seekers. Next.js 16 (App
Router) frontend + Python FastAPI backend (`backend/`) + Supabase (Postgres, Auth,
RLS) + Tailwind v4 + shadcn-on-Base-UI.

Read this file before touching anything. It is the whole onboarding — everything
a new session needs is here or in the repo. Nothing lives outside this folder.

Live deprecation to be aware of: the `middleware.ts` convention is deprecated in
favour of `proxy`. `src/middleware.ts` still works and still refreshes the
Supabase session on every request; migrate deliberately, not incidentally.

---

## 1. Hard constraints

**No external API calls.** The AI providers in `src/lib/ai/providers/` —
`anthropic.ts` and `openai.ts` — are intentionally throwing stubs. The app runs
entirely on `MockAiProvider`. Do not implement them unless the user explicitly
asks. This has been reverted once already.

The consequence for feature design: build AI-adjacent features so they work
**fully offline first**, as deterministic rule-based engines sitting behind the
same interface a model would use. The résumé generator, bullet rewriter, keyword
matcher and scorer are all built this way — dropping a real provider in later
changes one file and nothing else.

**Small, verified steps.** Work in tight increments and commit each one. Sessions
get interrupted; a half-finished sweep across thirty files is unrecoverable.

---

## 2. Running it

```bash
open -a Docker            # wait until `docker info` succeeds
npx supabase start        # API :54321 · Studio :54323 · Mailpit :54324
npm run db:reset          # applies migrations + seed. WIPES DATA.
npm run dev               # http://localhost:3000
```

`.env.local` is already present and gitignored. It holds the standard local
Supabase demo keys — dev-only, safe locally, never production. `.env.example`
documents every variable.

| Script | Does |
|---|---|
| `npm run db:start` / `db:stop` | Supabase stack up/down |
| `npm run db:reset` | Re-run all migrations + seed (destructive) |
| `npm run db:types` | Regenerate `src/lib/supabase/database.types.ts` — **run after every schema change** |
| `npm run build` | Full production build |

DB container: `supabase_db_Job_seeker_ai_startup`. Query it directly with:

```bash
docker exec supabase_db_Job_seeker_ai_startup psql -U postgres -d postgres -c "…"
```

### Verifying without Docker

If Supabase or Docker won't start, do **not** sit in a polling loop waiting.
Verify statically instead, and say plainly what's left unverified:

```bash
npx tsc --noEmit
npx eslint src
NEXT_PUBLIC_SUPABASE_URL="http://127.0.0.1:54321" \
NEXT_PUBLIC_SUPABASE_ANON_KEY="placeholder" npx next build
```

---

## 3. Gotchas that have bitten before

- **RLS alone is not enough.** API roles also need table `GRANT`s (migration
  `0003_grants.sql`). Without them, authenticated reads silently return `null`
  and the UI quietly falls back to defaults. If data "isn't loading" and there's
  no error, check grants before anything else.
- **`(dashboard)` is a route group and contributes no URL segment.** Dashboard
  pages must live under the literal `dashboard/` folder inside it — i.e.
  `src/app/(dashboard)/dashboard/<feature>/page.tsx`. A page placed directly in
  `(dashboard)/` resolves to `/<feature>`, not `/dashboard/<feature>`.
- **Never run `npm run build` while `next dev` is running.** They share `.next`;
  the build clobbers it and the dev server starts returning 404s. Kill the dev
  server first.
- **Flex items need `min-w-0` to shrink below their content.** The résumé studio
  is a fixed-width page between two rails; without `min-w-0` on the dashboard's
  main column it pushed the layout past the viewport and hid the right rail
  instead of scrolling the canvas.
- **A hydration mismatch usually means an id.** Anything that builds a document
  *during render* calls `newId()`, which is random, so the server and client
  disagree on `data-section-id`. Preview components therefore render
  client-only (see `src/components/resume/preview.tsx` — the reasoning, and why
  the obvious `useSyncExternalStore` fix does not work, is documented there).
- **shadcn here is built on Base UI, not Radix.** There is no `asChild` on most
  primitives — use `render={<a />}` / `render={<button />}`, plus `nativeButton`
  where a menu item must be a real button. `Button` has an `asChild` shim.
  `src/components/layout/user-menu.tsx` is the reference implementation.
- **Regenerate `database.types.ts` after schema changes**, or hand-edit it to
  match. Stale types compile fine and fail at runtime.
- **Turbopack caches hard.** If console errors look stale, kill the dev server,
  delete `.next`, restart.
- **Migrations are idempotent by design** (`if not exists`, `drop policy if
  exists`). The `NOTICE … does not exist, skipping` lines on a fresh reset are
  expected, not failures.

---

## 4. Layout of the codebase

```
src/app/(auth)/          login, signup, forgot-password
src/app/(dashboard)/     the authenticated app
src/app/r/[slug]/        PUBLIC read-only shared résumé (no auth)
src/lib/<feature>/       actions.ts (server actions) + pure domain logic
src/components/ui/       shadcn-on-Base-UI primitives
supabase/migrations/     0001 schema · 0002 RLS · 0003 grants · 0004 résumé studio
```

Every feature follows the same shape: pure logic in `src/lib/<feature>/`, server
actions in that folder's `actions.ts`, UI in `src/components/<feature>/`.

Providers are swappable behind interfaces — `src/lib/ai`, `src/lib/billing`,
`src/lib/notifications` each pick an implementation from an env var and default
to a mock. Never import a vendor SDK outside a provider file.

---

## 5. The résumé / CV studio

The largest subsystem. Worth understanding before editing anything under
`src/lib/resume/` or `src/components/resume/`.

### Content model (v2)

A document is `basics` + an **ordered list of sections**. Each section is one of
four kinds — `text`, `entries`, `tags`, `groups` — so a template renders *kinds*
and never needs to know "publications" from "experience". This is why sections
can be reordered, renamed, hidden, moved between columns and invented by the
user at no cost.

`normalizeContent()` in `src/lib/resume/schema.ts` accepts anything ever stored
in `resumes.content` — v2, v1, or junk — and always returns a valid v2 document.
**Never bypass it when reading from the database.**

### Templates are data, not components

`src/lib/resume/design.ts` is the single source of truth: 26 résumé + 12 CV
styles, each a `ResumeTheme` (layout, colour, type, density, page geometry). The
token vocabulary is 8 layouts × 8 header styles × 10 heading styles × 8
typefaces, plus density, margins, bullet glyphs and page size.

Adding a style = adding one config object. There is no component to write. This
is also the file to hand a designer.

The `resume_templates` table mirrors this catalogue for SQL-side reporting only
— **the app reads the TypeScript**, so the two cannot drift at runtime. If you
add a template, add the matching row in a new migration.

### Two renderers, one set of tokens

- `src/components/resume/doc/` — the HTML renderer (also the live editor)
- `src/components/resume/pdf/` — the @react-pdf renderer

Both consume the same **point-based** type scale. Because the on-screen page is
sized in inches and 1pt = 1/72in, a `10pt` heading is physically identical on
screen and in the export. That is what makes the preview genuinely WYSIWYG.
Change one renderer, change the other.

@react-pdf ships only Helvetica / Times / Courier, so `pdfFontFamily()` folds the
eight design fonts onto those three. That keeps exports fully offline with no
missing-glyph boxes.

### The offline intelligence

| File | Does |
|---|---|
| `roleLibrary.ts` | 24 role families: skills, summaries, accomplishment patterns |
| `generate.ts` | Role → complete draft. Pure and **deterministic** (seeded RNG) |
| `analysis.ts` | The résumé score. Every point traces to a named check |
| `keywords.ts` | JD keyword extraction + weighted matching |
| `rewrite.ts` | Rule-based bullet rewriting |
| `parse.ts` | Paste-an-existing-résumé importer |
| `export.tsx` | PDF / Word / ATS text / Markdown / HTML / JSON |

**Never invent facts on the user's behalf.** Where a number or date is missing,
these emit a visible `[…]` prompt for the user to fill in. A résumé with a
fabricated statistic is worse than one without — this is a product rule, not a
style preference.

### Sharing

`/r/[slug]` is public. Visibility is enforced by the `resumes_select_shared` RLS
policy (`is_public = true and share_slug is not null`), **not** by a check in the
page. Keep it that way — an unpublished document then cannot leak even if the
page is wrong.

---

## 6. Sparr additions (Assignment 3)

- **Python API** in `backend/` (FastAPI). The frontend calls it through
  `src/lib/api/client.ts` (browser) and `server.ts` (server components) with the
  Supabase session token as a Bearer header. The API forwards that token to
  PostgREST so RLS applies; the service-role key is used only in `routers/account.py`.
- **Career plan** (`/dashboard/career-plan`): résumé → salary → summary, stored in
  `career_plans` (migration `0005_sparr_core.sql`). Engines in `backend/app/engines/`
  are pure functions with tests (`cd backend && pytest`).
- **Applications** (`/dashboard/applications`): pipeline board over the `applications` table.
- **Privacy**: consent captured at signup, export/delete in Settings. Keep copy honest:
  the tools are rule-based, never call them "AI".
- After editing role data in `src/lib/resume/roleLibrary.ts`, regenerate
  `backend/app/data/roles.json` with `npx tsx scripts/export-roles.ts`.

---

## 6b. Marketing site & design system v2 (phase 1)

- Public pages live in `src/app/(marketing)/` (landing, pricing, privacy, waitlist) and share
  one layout with Lenis smooth scroll. They are **statically rendered**: do not read cookies
  or call Supabase on the server in this group. The header detects the session in the browser.
- `src/middleware.ts` runs only on `/dashboard`, `/login`, `/signup`, `/forgot-password`, `/auth`.
- Components are in `src/components/mk/`. Product imagery is built in code (`screens.tsx`) and
  is fictional sample data, labelled as such. Never add invented logos, quotes or statistics.
- Plan prices/allowances in `src/lib/marketing/plans.ts` are tested against `supabase/seed.sql`.
  Only the interview allowance is enforced in-app today; template/cover-letter limits are not.
- Tests: `npm test` (vitest). Roadmap: `docs/ROADMAP.md`.

---

## 6c. App shell & testing without Docker (phase 2)

- Shell: `src/app/(dashboard)/layout.tsx` → `AppFrame` (focus routes), `SidebarNav`
  (groups from `src/lib/nav.ts`), `MobileNav` (portalled drawer — the topbar's
  `backdrop-filter` would otherwise trap a fixed overlay), `CommandPalette` (⌘K),
  `NewMenu`. Add a destination once in `src/lib/nav.ts`; sidebar, drawer and
  palette all read it.
- Today home logic is pure (`src/lib/today/insights.ts`, tested).
- In-app primary actions are black (`Button` default, `SubmitButton inline`);
  the purple brand button is for auth and marketing.
- Destructive server-action forms use `ConfirmSubmit`.
- Grids that hold truncated rows need `grid-cols-1` and `min-w-0` on mobile;
  an implicit track sizes to content and pushes cards off-screen.
- Monaco is self-hosted: `scripts/copy-monaco.mjs` runs before `dev`/`build`
  and copies it to `public/monaco` (gitignored). No CDN at runtime.

**Mock harness** — the whole app, including the FastAPI backend, against an
in-memory Supabase stand-in, for when Docker is unavailable:

```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=mock npm run build
scripts/harness.sh                     # :54321 mock · :8000 API · :3100 app; seeds a career plan
node scripts/screenshot-app.mjs out/   # logs in, screenshots every dashboard route, reports errors
scripts/harness.sh stop
```

Demo login: `demo@sparr.test` / `demo-password` (fictional user, fixtures in
`scripts/mock-fixtures.ts`). The mock covers the PostgREST/GoTrue subset the
app uses; it does **not** enforce RLS, so it is no substitute for a real
`db:reset` when policies or migrations change.

---

## 6d. Job workspace (phase 3)

- Every application is a record. Schema in `0006_job_workspace.sql`: new
  `applications` columns plus `application_events` (history), `application_tasks`
  (job-linked or standalone) and `application_views` (saved filters).
- API: `backend/app/routers/applications.py` (jobs, events, views) and
  `tasks.py` (tasks, `/api/agenda` for Today and the calendar). Only `note` and
  `interview` events can be written by hand; the rest are logged by the API.
  Anything attached to a job goes through `_own_application` first.
- Pure logic in `src/lib/jobs/`: `model.ts` (labels, `blankApplication`,
  `formatSalary`), `query.ts` (filters/sort/URL round-trip; a saved view is a
  serialised query), `parse-posting.ts` (paste-a-posting reader: leaves a field
  empty rather than guess), `dates.ts` (day vs instant handling). All tested.
- UI in `src/components/jobs/`: `workspace.tsx` → board/table/calendar views and
  `capture-dialog.tsx`; `job-page.tsx` → description + fit, rounds, tasks,
  timeline, documents, details. `TaskList` is shared with Today (`up-next.tsx`).
- `node scripts/check-jobs.mjs` drives the whole flow in a browser against the
  harness (capture, job page, views, ⌘K, Today, axe, phone width). Restart the
  harness first: the mock keeps the data a previous run created.

---

## 6e. Tailoring, cover letters & free tools (phase 4)

- `src/lib/resume/tailor.ts`: pure, tested. Reorders bullets and skills by
  posting relevance, optionally sets the headline, adds only user-confirmed
  skills. `tailor-actions.ts` makes the copy, links it to the job and opens the
  studio with `?job=<id>&tailored=1` (the studio shows a "Tailored copy for"
  strip and opens its Tailor tab with the posting loaded).
- `src/lib/cover-letter/compose.ts`: the rule-based letter. The mock provider's
  `cover_letter` hint delegates to it; the résumé travels in `mockContext` as
  JSON. Never let it invent a fact: anything unknown is a `[prompt]`.
- `src/lib/ats/check.ts`: readability checks on pasted text plus the existing
  scorer and keyword matcher.
- Salary: one engine, `backend/app/engines/salary.py`. Signed-in callers use
  `/api/salary/estimate`, the public site `/api/public/salary-estimate`
  (`routers/tools.py`, rate-limited). `SalaryTool` (`src/components/salary/`)
  serves both via `mode`. `src/lib/api/public.ts` has no Supabase import.
- Public tools: catalogue and copy in `src/lib/marketing/tools.ts` (tested: no
  "AI", no statistics). Pages in `src/app/(marketing)/tools/`, frame in
  `src/components/mk/tools/tool-page.tsx`, islands in `src/components/tools/`.
  Adding a tool = a catalogue entry, a page and an island; header, footer,
  sitemap and the landing teaser pick it up.
- `node scripts/check-phase4.mjs` drives all of it in a browser against a fresh
  harness (tools signed out, tailoring, cover letter, salary, axe, phone width).

---

## 6f. Interview lab (phase 5)

- Engines in `src/lib/interview/` (pure, tested): `bank.ts` (competencies,
  behavioural and role questions), `answer.ts` (the answer rubric and the
  follow-up it picks), `stories.ts` (STAR checks, coverage, résumé drafts),
  `prep.ts` (a job's prep pack), `practice.ts` (practice-room logic),
  `interviewer.ts` (chat rounds) and `mcq.ts` (multiple-choice bank).
- Data: `0007_interview_lab.sql` adds `stories` and `practice_attempts`; the
  API is `backend/app/routers/stories.py` (`/api/stories`,
  `/api/practice-attempts`), which checks a linked job or story is the
  caller's (`_own_application`, `_own_story`).
- Screens: `/dashboard/stories` (`src/components/stories/`), `/dashboard/practice`
  (`src/components/practice/`; `use-recorder.ts` keeps audio on the device),
  and the prep panel on the job page (`src/components/jobs/prep-panel.tsx`).
- Mock interviews: the mock provider delegates to `interviewer.ts`, `mcq.ts`
  and `src/lib/coding/grade.ts`. Scores always come from the rubric or the
  tests, never from provider text.
- Coding: `src/lib/coding/problems.ts` (bank, starters), `runner.ts` (JS worker,
  Pyodide worker), `grade.ts` (comparison, complexity estimate, review). Every
  test case must pass `reference.ts` in JS, and the Python references must
  pass too (run them with python3 when you add a problem). Pyodide is copied
  to `public/pyodide` by `scripts/copy-pyodide.mjs` (gitignored).
- `node scripts/check-phase5.mjs` drives all of it against a fresh harness,
  using Chromium's fake microphone. It resets the demo user's interview
  allowance through the mock REST API.

---

## 6g. Network, offers, insight (phase 6)

- Engines (pure, tested): `src/lib/network/contacts.ts` (cadence per
  relationship, `nextFollowUp`, `warmth`, `awaitingReply`, `dueFollowUps`,
  `networkSummary`, outreach `draftMessage` with `[prompts]`),
  `src/lib/offers/compare.ts` (`money`, `compareOffers`, `observations`; no
  tax, cost-of-living or currency conversion, ever) and
  `src/lib/insights/funnel.ts` (`journey`, `funnel`, `bySource`, `stalled`,
  `weeklyActivity`, `weeklyReview`; rates withheld below `MIN_SAMPLE`).
- Data: `0008_network_offers.sql` adds `contacts`, `contact_touches`,
  `application_contacts` and `offers`. API: `backend/app/routers/network.py`
  (`/api/contacts`, `/api/applications/{id}/contacts`) and `offers.py`
  (`/api/offers`, and `/api/insights`, which returns trimmed rows only; the
  maths runs in the app). Every link goes through `_own_contact` /
  `_own_application` first.
- Screens: `/dashboard/network` (`src/components/network/`), `/dashboard/offers`
  (`src/components/offers/`), `/dashboard/insights`
  (`src/components/insights/`); People and Offer panels on the job page; Keep
  in touch and This week cards on Today (`src/components/today/this-week.tsx`).
- `node scripts/check-phase6.mjs` drives all of it against a fresh harness.
- An `sr-only` element inside an `overflow-x-auto` box escapes the clipping
  unless the box is `relative`, and an `sr-only` `<table>` ignores its 1px
  width: wrap it in an `sr-only` div. Both caused 390px overflow here.

---

## 6h. Campus & platform (phase 7)

- Data: `0009_campus_platform.sql` adds `public_profiles`, `calendar_feeds`,
  `reminder_prefs`, `referral_codes`, `referrals`, `cohorts`, `cohort_members`,
  `cohort_snapshots`, plus `profiles.onboarded_at` / `search_stage`. It
  **revokes** the default table grants before granting column-level ones (0003's
  default privileges would otherwise make the restrictions meaningless).
- API: `routers/profile.py` (`/api/me`, onboarding, `/api/reminders/prefs`,
  `/api/public-profile`, public `/api/public/profile/{slug}`), `calendar.py`
  (feed token and the unauthenticated `.ics`), `referrals.py`, `cohorts.py`.
  `engines/ics.py` builds the feed. `db.py` has `get_service_db` (RLS-bypassing,
  needs `SUPABASE_SERVICE_ROLE_KEY`) and `get_anon_db`; use the service DB only
  where the caller cannot see the rows yet, and check permissions in the route.
- Privacy rule: a cohort admin reads only snapshots of members with
  `share_progress` on, and only counts. Never add a query that gives an admin a
  member's applications, notes, contacts or answers.
- Pure logic (tested): `src/lib/cohort/report.ts` (summary, nudges, CSV with
  formula-injection protection), `src/lib/reminders/digest.ts`,
  `src/lib/profile/slug.ts`. The digest is built in the browser
  (`DigestRunner`) and filed by `saveDigest`; cohort snapshots are refreshed by
  `CohortSync` on Today; referral codes ride in `user_metadata.referral_code`
  from `/signup?ref=` and are claimed once by `ReferralClaim` in the layout.
- Screens: `/dashboard/welcome`, `/dashboard/profile`, `/dashboard/cohort` and
  `/dashboard/cohort/[id]`, public `/p/[slug]`, and cards on Settings.
- `node scripts/check-phase7.mjs` drives all of it against a fresh harness
  (needs `SUPABASE_SERVICE_ROLE_KEY=mock-service`, which `harness.sh` sets).
- Stripe is not wired: billing stays on the mock provider (§1).

---

## 6i. Launch readiness (phase 8)

- Public pages: `/features` (from `src/lib/marketing/features.ts`) and `/campus`
  (from `campus.ts`). Both are static; add a feature to the catalogue only when
  it ships. Header, footer and sitemap already link them.
- The privacy notice is `src/lib/marketing/privacy-notice.ts` (a test reads it).
  Changing what the app stores or shares means changing the notice and bumping
  `PRIVACY_NOTICE_VERSION` in `src/lib/privacy.ts`.
- Headers: web app in `next.config.ts` (no CSP, see the roadmap for why), API in
  the middleware in `backend/app/main.py`. The permissions policy must keep
  `microphone=(self)` or the practice room stops recording.
- Error states: `src/app/error.tsx`, `global-error.tsx`, the dashboard's own
  `error.tsx`, and `not-found.tsx`, all through `components/layout/error-view.tsx`.
- `node scripts/check-phase8.mjs` checks the pages, links, headers, 404, axe and
  phone width against the harness.

---

## 7. Current state

Feature-complete MVP. Auth, résumé/CV studio, cover letters, mock interviews
(chat / MCQ / coding), job-board waitlist, salary negotiator, notifications,
pricing and billing scaffolding, settings.

Everything runs offline against local Supabase and the mock providers. There are
no live third-party integrations, by design.

Worth knowing about the data model: the `handle_new_user` trigger fires on
signup and auto-creates the profile, a free subscription and a `usage_credits`
row. The free plan allows 3 mock interviews per month, and that gating is live —
interview creation checks it.

The coding interview round uses Monaco, and its tests run in the browser
(JavaScript in a worker, Python on Pyodide). Interview screens (and only those)
are wrapped in `AntiCheatBoundary`, which disables paste and right-click.

Plausible next steps, if asked: real LLM wiring (see the constraint in §1 first),
Stripe in `src/lib/billing/providers/stripe.ts`, more coding languages,
scheduled reminder delivery via a real email provider, deployment.

### Known housekeeping

`nvidiakeys.env` holds an unused `NVIDIA_API_KEY`. It is now gitignored and
untracked, but it **remains in git history** (commit `7c26c93`). Rotate that key
before sharing or publishing this repository.
