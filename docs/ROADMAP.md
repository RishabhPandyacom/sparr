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
  real-browser check of every public page. Database-backed flows are verified
  against a real Postgres where one is available, and the gap is stated
  plainly where it is not.

| Phase | Scope | Status |
|---|---|---|
| **1. Brand & marketing site** | New design system (tokens, type, motion), landing page with smooth scroll storytelling, pricing, auth screens, legal pages, SEO infrastructure (metadata, sitemap, robots, OG image, JSON-LD) | in progress |
| **2. App shell & restyle** | New sidebar/topbar, `⌘K` command palette, dark mode, toasts and empty states, every existing dashboard screen moved to the new system, a real "Today" home | planned |
| **3. Job workspace** | Jobs as records: table, board, calendar and timeline views, saved filters, custom fields, per-job page with notes/documents/rounds/offer, paste-a-job-description capture, tasks and reminders, activity log | planned |
| **4. Tailor engine & free tools** | Résumé against job description fit and one-click tailored versions, ATS checker, public no-signup tools (ATS checker, salary calculator, cover letter) as SEO entry points | planned |
| **5. Interview lab** | STAR story bank, role question banks, voice practice in the browser (filler words, pace, replay), deeper rubrics, in-browser coding test runner | planned |
| **6. Network, offers, insight** | Contacts and referral CRM with follow-up cadence, offer comparison, funnel analytics, auto-written weekly review | planned |
| **7. Campus & platform** | Cohort admin and placement reports, Stripe billing, calendar feed, email reminders, onboarding, referrals, public profile | planned |

## Decisions already made

- **Palette:** warm paper background, near-black ink, one brand accent
  (indigo-violet), soft pastel panels for illustration. Replaces the
  neobrutalist system in `DESIGN.md` (kept for reference until phase 2 finishes
  the migration).
- **Type:** Geist (UI and headings) with Instrument Serif for editorial emphasis.
- **Motion:** Lenis smooth scroll + Motion scroll-linked transforms. Only
  `transform` and `opacity` animate. Everything has a `prefers-reduced-motion`
  fallback.
- **AI:** stays rule-based. Copy never says "AI-powered".
- **Imagery:** product UI compositions built in code (crisp, themeable,
  animated), swapped for real screenshots once the app has demo data.
