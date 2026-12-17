/**
 * What Sparr does, grouped by the stage of a job search. One catalogue for the
 * /features page. Every item describes something that ships and works today;
 * copy rules as elsewhere: no statistics we did not measure, never "AI".
 */
export type FeatureGroup = {
  id: string;
  title: string;
  blurb: string;
  tint: "mint" | "sky" | "butter" | "peach" | "lilac";
  items: { title: string; body: string }[];
};

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    id: "track",
    title: "Find and track",
    blurb: "Every job is a record, and everything you make for it hangs off that record.",
    tint: "sky",
    items: [
      {
        title: "Application workspace",
        body: "See your search as a board, a table or a calendar. Filter once and save it as a view; your filters live in the URL, so a refresh or a bookmark keeps them.",
      },
      {
        title: "Paste a posting",
        body: "Paste a job ad and Sparr fills in the company, role, location, pay and work mode it can find, and leaves a field empty rather than guess.",
      },
      {
        title: "A page for every job",
        body: "Keyword fit against your résumé, interview rounds, tasks, notes, linked documents and an automatic timeline of what changed and when.",
      },
      {
        title: "Calendar feed and daily digest",
        body: "Subscribe to a private calendar link for interviews, deadlines and due dates, and turn on a daily digest of what needs you in the next few days.",
      },
    ],
  },
  {
    id: "materials",
    title: "Build your materials",
    blurb: "Documents that read well to people and parse cleanly in screening software.",
    tint: "mint",
    items: [
      {
        title: "Résumé and CV studio",
        body: "A live editor with 38 styles, reorderable sections and a score where every point traces to a named check. Export to PDF, Word, plain text, Markdown, HTML or JSON.",
      },
      {
        title: "Tailored copies per job",
        body: "One click makes a copy for a posting: bullets and skills reordered by relevance, and only skills you confirm are added.",
      },
      {
        title: "Cover letters from your own experience",
        body: "Drafts built from the lines in your résumé. Anything Sparr cannot know stays a visible [prompt] for you to fill in, never an invented fact.",
      },
      {
        title: "ATS readability check",
        body: "Paste your résumé to see what a screening system can read, and match it against a job description. It is free and nothing is uploaded.",
      },
    ],
  },
  {
    id: "practise",
    title: "Practise",
    blurb: "Rehearse out loud, build a bank of stories, and get feedback you can read the reasoning for.",
    tint: "butter",
    items: [
      {
        title: "Practice room",
        body: "Answer typed or spoken. Recordings stay on your device and are measured for pace and pauses; the answer is scored against a rubric you can read.",
      },
      {
        title: "Story bank",
        body: "Keep your best examples in the STAR shape, see which competencies they cover, and draft a story from a numbers-backed résumé bullet.",
      },
      {
        title: "Mock interviews",
        body: "Chat, multiple-choice and coding rounds. Coding is tested in the browser in JavaScript or Python, and a scored review follows every round.",
      },
      {
        title: "Prep pack per job",
        body: "Questions picked from the posting and your role, linked to the stories that fit them.",
      },
    ],
  },
  {
    id: "decide",
    title: "Network and decide",
    blurb: "The people and the numbers behind the offer.",
    tint: "peach",
    items: [
      {
        title: "Network",
        body: "Keep the recruiters, referrers and mentors in your search, log each conversation, and see who is due a follow-up, with a cadence per relationship.",
      },
      {
        title: "Outreach drafts",
        body: "Six message types, from a first note to a thank-you. What Sparr does not know stays a [prompt].",
      },
      {
        title: "Offer comparison",
        body: "Offers side by side by yearly and first-year value, with your own 1 to 5 ratings and weights. No tax or cost-of-living is assumed.",
      },
      {
        title: "Salary negotiator",
        body: "An indicative range with every multiplier shown, and a negotiation script in the style you choose.",
      },
    ],
  },
  {
    id: "learn",
    title: "See how it is going",
    blurb: "Honest numbers, and nothing compared with other people.",
    tint: "lilac",
    items: [
      {
        title: "Insights and weekly review",
        body: "Your funnel, sources and activity, plus a short review written from your own counts. Rates are held back until there is enough data to mean something.",
      },
      {
        title: "Career plan",
        body: "Your résumé, target role and salary goal become a readiness score and a short list of next steps, with the working shown.",
      },
    ],
  },
  {
    id: "share",
    title: "Share, only if you choose",
    blurb: "Two ways to be seen, both off until you switch them on.",
    tint: "sky",
    items: [
      {
        title: "Public profile",
        body: "A one-page introduction at your own address. It is private until you publish it, and it shows only what you write there.",
      },
      {
        title: "Cohorts for courses and careers teams",
        body: "Join with an invite code. Share progress with your admins if you want to, and see exactly what they see.",
      },
    ],
  },
];

export const FEATURE_COUNT = FEATURE_GROUPS.reduce((n, g) => n + g.items.length, 0);
