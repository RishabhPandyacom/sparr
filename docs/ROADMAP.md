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
| **3. Job workspace** | Jobs as records: table, board, calendar and timeline views, saved filters, custom fields, per-job page with notes/documents/rounds/offer, paste-a-job-description capture, tasks and reminders, activity log | planned |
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

## Known gaps (not hidden, not yet fixed)

- Only the mock-interview allowance is enforced; template and cover-letter plan
  limits are advertised but not checked in-app.
- Billing runs on the mock provider; there is no live payment.
- Privacy page and notice have not been reviewed by a lawyer.
- `nvidiakeys.env` is untracked but its key remains in git history
  (commit `7c26c93`). Rotate it before the repository is shared.
