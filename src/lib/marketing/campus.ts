/**
 * Copy for /campus: what a cohort is for a course lead or careers team, and
 * what it does and does not reveal. Plain claims only: no statistics, no
 * named institutions, no promises about outcomes.
 */
export const CAMPUS = {
  metaTitle: "Sparr for campuses: placement reports built on student consent",
  metaDescription:
    "Run a cohort for your course or careers team. Students choose whether to share progress, admins see counts and never applications, notes or contacts, and the placement report exports to CSV.",
  seesLabel: "What an admin sees",
  sees: [
    "A member's name, only while that member shares",
    "How many jobs they have at each stage: wishlist, applied, interviewing, offer, rejected, accepted",
    "Interview rounds and practice answers in the last 30 days",
    "The date they were last active",
  ],
  neverLabel: "What an admin never sees",
  never: [
    "Company names or job titles",
    "Notes, contacts, messages or recordings",
    "Résumés, cover letters or interview answers",
    "Anyone who has not chosen to share, beyond a head count",
  ],
  steps: [
    { title: "Create a cohort", body: "Name it, and share the invite code with your group. Codes can be replaced any time." },
    { title: "Students opt in", body: "Each member decides, per cohort, whether to share. It is off by default, and switching it off deletes their counts from your report." },
    { title: "Read the report", body: "See how many sharing members are applying, interviewing, holding offers and placed, who may want a conversation, and download it as CSV." },
  ],
  faq: [
    {
      q: "Can we see individual applications?",
      a: "No. Admins see counts per stage for members who share. The company, the role, the notes and everything else stay with the student.",
    },
    {
      q: "What if students do not share?",
      a: "Then the report is smaller, and says so. It always states how many members share out of how many belong, and every figure describes sharing members only, never the whole cohort.",
    },
    {
      q: "Does Sparr rank students?",
      a: "No. The report shows counts and a list of members who may want a conversation, such as someone who has not applied yet. It is a prompt to reach out, not a score. Members who have already accepted an offer are left off it.",
    },
    {
      q: "Why are some percentages missing?",
      a: "Rates are shown only once at least five members share. With fewer people a percentage misleads, so the report shows plain counts until there is enough to say more.",
    },
    {
      q: "What does it cost?",
      a: "Creating a cohort does not need a paid plan today. If that changes, it will be announced before it does.",
    },
    {
      q: "Can a student leave, and what happens to their data?",
      a: "Yes, any time. Their shared counts are deleted from the cohort, and everything in their own account stays theirs. Admins can also remove a member.",
    },
    {
      q: "How do students join?",
      a: "With the invite code, from the Cohort page in their account. Anyone with the code can join, so share it with your group only.",
    },
  ],
} as const;
