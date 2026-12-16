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
| **4. Tailor engine & free tools** | One-click tailored résumé copies per job (bullets and skills reordered, headline set, only confirmed skills added); cover letters drafted from the user's own résumé lines; ATS readability check; one salary engine for the app and the web; public `/tools` (ATS checker, keyword finder, salary calculator, cover-letter generator) with FAQ and structured data | **done** |
| **5. Interview lab** | STAR story bank with coverage and résumé drafts; practice room (typed or spoken, recorded and measured in the browser, rubric feedback, follow-ups, history); a rule-based interviewer for chat rounds; a multiple-choice bank with explanations; coding rounds whose tests run in the browser in JavaScript or Python; a prep pack on every job page | **done** |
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

- **Tailoring reorders, never rewrites (phase 4).** A tailored copy leads each
  role with the bullets the posting cares about and puts matching skills first.
  Wording, dates, employers and numbers are copied exactly, and a missing skill
  is added only when the user ticks it. The original résumé is never changed.
- **Cover letters quote the user (phase 4).** The composer
  (`src/lib/cover-letter/compose.ts`) builds the letter from the résumé bullets
  that best match the posting and names only skills the résumé lists. What it
  cannot know (why this company) is a visible `[prompt]`; the editor counts the
  prompts left. It sits behind the mock text provider, so a real model later
  replaces it without touching the page.
- **One salary engine (phase 4).** The Python engine that the career plan uses
  now also backs the Salary Negotiator and the public calculator
  (`POST /api/public/salary-estimate`, no account, soft per-client limit). The
  separate USD-only TypeScript estimator was deleted because it gave different
  numbers.
- **Negotiation scripts are free.** They were listed as Premium-only but were
  never gated, and the public tool gives them away, so pricing and the seed now
  say so.
- **Free tools run in the browser.** The ATS checker, keyword finder and
  cover-letter generator reuse the app's pure engines client-side, so nothing
  typed is uploaded. The pages are static and say exactly that.

- **One answer rubric, published (phase 5).** `src/lib/interview/answer.ts`
  scores structure (situation, task, action, result), specifics, ownership
  ("I" vs "we"), length, filler words and, when spoken, pace. Every point is a
  named check the person can read, and the biggest gap picks the follow-up
  question. The practice room, chat interviews and story rehearsal all use it.
  It judges the shape of an answer, never whether it's true, and says so.
- **Voice stays on the device.** Recording (MediaRecorder) and delivery
  measurement (Web Audio) never upload anything. Live transcription uses the
  browser's speech service, which can send audio to the browser's maker, so
  it is off by default and the page says so; without it, people type the gist
  and still get delivery numbers.
- **The interviewer plans, then adapts.** Five questions from the topic
  (opener, competencies the topic names, role questions when it names a role),
  with one follow-up when an answer scores under the difficulty's bar. The
  final score folds follow-up answers into the question they followed. It is
  seeded by the session id, so a reload shows the same interview.
- **Coding runs in the browser, scored by tests.** JavaScript runs in a fresh
  Web Worker per run (killed after 4 s); Python runs on Pyodide, self-hosted
  like Monaco. Every test case is checked against reference solutions in both
  languages (`src/lib/coding/coding.test.ts`). Java was dropped rather than
  kept review-only. Outcomes are reported by the browser, which is fine for
  self-practice and must never be used to rank people.
- **Stories are written by the person.** Drafts from the résumé take only
  bullets with a number; the bullet becomes the action, and every other part
  is a `[prompt]`.

## Known gaps (not hidden, not yet fixed)

- Migrations `0006_job_workspace.sql` and `0007_interview_lab.sql` are
  verified by the API tests and the mock harness, not yet by `npm run db:reset`
  against real Postgres (no Docker in the build environment). Run them before
  deploying; the story bank and practice history need 0007.
- Coding test outcomes are self-reported by the browser (see above), and the
  hidden tests ship to the page because the browser must run them.
- Spoken answers are scored on the transcript or typed gist; the recording
  itself is measured for pace and pauses only.
- No reminders leave the app yet: due tasks and rounds show on Today and the
  calendar only. Email delivery is phase 7.

- The ATS checker reads pasted text, not PDF or Word files. A file importer
  needs a client-side PDF text extractor; deferred rather than half-built.
- The public salary limiter is in memory, so it is per server instance and
  resets on a cold start. It is a courtesy brake, not abuse protection.

- Only the mock-interview allowance is enforced; template and cover-letter plan
  limits are advertised but not checked in-app.
- Billing runs on the mock provider; there is no live payment.
- Privacy page and notice have not been reviewed by a lawyer.
- `nvidiakeys.env` is untracked but its key remains in git history
  (commit `7c26c93`). Rotate it before the repository is shared.
