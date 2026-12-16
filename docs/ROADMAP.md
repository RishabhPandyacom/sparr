# Sparr roadmap

Product thesis: **the workspace for the job search.** Every job is a record, and
everything the user makes (tailored résumé, cover letter, interview prep,
contacts, tasks, offer) attaches to it. Visual direction: Notion's calm craft
and Clay's confident product-led storytelling.

Rules for every phase:

- One phase = one shippable, verified increment. Small commits inside it.
- Features are real or they are not on the site. No invented logos, quotes or
  statistics, and no claims about features that have not shipped.
- Rule-based engines behind the existing provider interfaces (`AGENTS.md` §1).
  A real LLM later changes one provider file.
- Verified before "done": `tsc`, `eslint`, unit tests, production build, and a
  real-browser check of every public page and, through the mock harness, every
  dashboard screen (status, console errors, mobile overflow, axe). Database-backed flows are verified
  against a real Postgres where one is available, and the gap is stated
  plainly where it is not.

| Phase | Scope | Status |
|---|---|---|
| **1. Brand & marketing site** | New design system (tokens, type, motion), landing page with smooth scroll storytelling, pricing, auth screens, legal pages, SEO infrastructure (metadata, sitemap, robots, OG image, JSON-LD) | **done** |
| **2. App shell & restyle** | New sidebar/topbar, `⌘K` command palette, every existing dashboard screen moved to the new system, a real "Today" home, drag-and-drop pipeline board, studio fit-to-width and focus mode, self-hosted Monaco. Dark mode deferred (below) | **done** |
| **3. Job workspace** | Jobs as records (work mode, pay, deadline, priority, tags, source, linked résumé and cover letter); board, table and calendar views over one URL-driven filter; saved views; paste-a-posting capture; per-job page with keyword fit, interview rounds, tasks, notes and an automatic activity log; Today agenda and tasks; jobs in `⌘K`. Reminders by email move to phase 7 | **done** |
| **4. Tailor engine & free tools** | Résumé against job description fit and one-click tailored versions, ATS checker, public no-signup tools (ATS checker, salary calculator, cover letter) as SEO entry points | planned |
| **5. Interview lab** | STAR story bank, role question banks, voice practice in the browser (filler words, pace, replay), deeper rubrics, in-browser coding test runner | planned |
| **6. Network, offers, insight** | Contacts and referral CRM with follow-up cadence, offer comparison, funnel analytics, auto-written weekly review | planned |
| **7. Campus & platform** | Cohort admin and placement reports, Stripe billing, calendar feed, email reminders, onboarding, referrals, public profile | planned |

## Decisions already made

- **Palette:** warm paper background, near-black ink, one brand accent
  (indigo-violet), soft pastel panels for illustration. Replaces the
  neobrutalist system in `DESIGN.md`. Migration finished in phase 2: the old
  `--brand-*` variables now point at v2 values, so any class that still uses
  them renders in the new palette.
- **Type:** Geist (UI and headings) with Instrument Serif for editorial emphasis.
- **Motion:** Lenis smooth scroll + Motion scroll-linked transforms. Only
  `transform` and `opacity` animate. Everything has a `prefers-reduced-motion`
  fallback.
- **AI:** stays rule-based. Copy never says "AI-powered".
- **Imagery:** product UI compositions built in code (crisp, themeable,
  animated), swapped for real screenshots once the app has demo data.
- **Dark mode: deferred.** A few surfaces (résumé canvas, code editor frame,
  marketing compositions) set colours directly. Doing it properly means moving
  those to tokens first; a half-dark app looks worse than a light one.
- **App shell:** light sidebar grouped as Workspace / Materials / Practice, plan
  usage pinned at the bottom. The résumé studio is a *focus route*: the sidebar
  folds into the menu button so the page gets the width (`app-frame.tsx`).
- **Today is rule-based too.** Setup checklist, follow-up nudges (Applied for 7+
  days) and pipeline counts live in `src/lib/today/insights.ts` and are tested.

- **Tags, not custom fields (phase 3).** Arbitrary user-defined fields were cut:
  they need a schema editor, typed storage and per-field filters, and most of
  what students want from them ("grad program", "visa sponsor", "referral") is
  a label. Tags cover that, filter and save in views, and stay cheap. Revisit
  only if users ask for typed values (numbers, dates) on their own fields.
- **Job data goes through the Python API**, like career plans. The API writes
  the history (created, stage moves, edits, completed tasks) so it cannot be
  forged from the browser, and checks job ownership before attaching rounds or
  tasks, because Postgres foreign-key checks bypass row-level security.
- **Fit is measured against the linked résumé**, else the primary, else the
  newest. The job's own company name and location are removed from the posting
  first so they never count as skills.
- **Dates:** calendar days (deadlines, due dates) are formatted in UTC so they
  never shift; instants (interview rounds) render only after hydration, in the
  viewer's zone.

## Known gaps (not hidden, not yet fixed)

- Migration `0006_job_workspace.sql` is verified by the API tests and the mock
  harness, not yet by `npm run db:reset` against real Postgres (no Docker in
  the build environment). Run it before deploying.
- No reminders leave the app yet: due tasks and rounds show on Today and the
  calendar only. Email delivery is phase 7.

- Only the mock-interview allowance is enforced; template and cover-letter plan
  limits are advertised but not checked in-app.
- Billing runs on the mock provider; there is no live payment.
- Privacy page and notice have not been reviewed by a lawyer.
- `nvidiakeys.env` is untracked but its key remains in git history
  (commit `7c26c93`). Rotate it before the repository is shared.
