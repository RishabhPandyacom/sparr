/**
 * The privacy notice, as data so the page and its test read one source.
 * It must describe what the code does: when a feature that stores or shares
 * data changes, change this, and bump PRIVACY_NOTICE_VERSION in ../privacy.ts.
 */
export type NoticeSection = { id: string; title: string; paragraphs: string[]; points?: string[] };

export const PRIVACY_SECTIONS: NoticeSection[] = [
  {
    id: "collect",
    title: "What we collect",
    paragraphs: [
      "Your name and email address, and the things you choose to put into Sparr. Your password is handled by our sign-in provider; Sparr never sees it.",
    ],
    points: [
      "Documents: résumés, CVs and cover letters.",
      "Your search: the jobs you track (company, role, pay, notes, tags, dates), tasks, interview rounds, offers and your ratings of them.",
      "Practice: interview answers and scores, stories you write, and typed or transcribed practice answers.",
      "Your plan: target role, skills and salary figures you enter. Salary and résumé inputs are optional.",
      "Your network: the people you add (name, employer, role, and any email, phone, LinkedIn link, notes and conversation log you type).",
      "Settings: reminder preferences, and, if you create them, a calendar link, an invite code and a public profile.",
    ],
  },
  {
    id: "others",
    title: "Information about other people",
    paragraphs: [
      "Contacts are details about someone else, kept by you for your own use. Sparr does not contact them, and does not use their details for anything but showing them to you. Keep to what you would be comfortable with them seeing. Exporting or deleting your account includes them.",
    ],
  },
  {
    id: "why",
    title: "Why",
    paragraphs: [
      "Only to run the tools you use. We do not sell data, show advertising or build profiles to sell. Sparr does not use advertising or analytics trackers.",
    ],
  },
  {
    id: "where",
    title: "Where it lives",
    paragraphs: [
      "In a managed PostgreSQL database (Supabase). Row-level security means one account can only read its own rows, and the Sparr API forwards your sign-in token so the database itself enforces that, not just application code.",
      "In four cases the API uses a server key that can see more than you can, and checks permissions itself: deleting your account, joining a cohort with an invite code, recording a referral, and serving a calendar feed you created.",
    ],
  },
  {
    id: "recordings",
    title: "Recordings and speech",
    paragraphs: [
      "When you answer out loud in the practice room, the recording stays in your browser. It is measured there for pace and pauses and is never uploaded. If you switch on speech-to-text, the transcription is done by your browser's own speech service, which can send audio to the browser's maker. It is off by default and the page says so.",
    ],
  },
  {
    id: "who",
    title: "Who sees it",
    paragraphs: [
      "You, and anyone you choose to share with, as described next. Sparr's scoring, salary estimates and drafting are rule-based: your content is not sent to an external AI model, advertiser or data broker.",
    ],
  },
  {
    id: "sharing",
    title: "Sharing you control",
    paragraphs: ["Each of these is off until you switch it on, and you can switch it off again."],
    points: [
      "Cohorts: if you join a course or careers team's cohort, you decide, per cohort, whether to share progress. When you do, its admins see your name, the number of jobs at each stage, interview rounds and practice answers in the last 30 days, and the date you were last active. They never see company names, notes, contacts, résumés or answers. Turning sharing off deletes those counts from the cohort.",
      "Public profile: a one-page introduction at an address you pick. Private until you publish it, hidden from search engines unless you also allow that, and limited to what you write there. A résumé appears on it only if that résumé is itself shared.",
      "Shared résumé links: a document you publish can be read by anyone with its link until you unpublish it.",
      "Calendar feed: a private link that lists your interview, deadline and due dates, company names and the follow-up dates you set. Anyone with the link can read it, so treat it like a password. You can replace or delete it at any time.",
      "Referrals: if someone joins with your invite link, you see how many people have, and not who.",
    ],
  },
  {
    id: "browser",
    title: "Cookies and your device",
    paragraphs: [
      "Sparr sets cookies to keep you signed in, and stores a few small preferences in your browser (for example the weights on the offer comparison and the date of your last daily digest). There are no advertising or tracking cookies.",
    ],
  },
  {
    id: "rights",
    title: "Your rights",
    paragraphs: [
      "Download everything we hold about you as JSON, or permanently delete your account and all of its data, any time from Settings, under Privacy and data. Deleting your account removes your cohort memberships and shared counts, your public profile and your calendar link.",
    ],
  },
  {
    id: "changes",
    title: "Changes to this notice",
    paragraphs: [
      "When the notice changes materially its version changes, and the version you agreed to at sign-up is stored with your account. This version replaces the earlier one, which did not cover cohorts, public profiles, calendar feeds, contacts or recordings.",
    ],
  },
];
