/**
 * The free public tools: one catalogue for the hub, each tool page, the header,
 * the footer and the sitemap. Copy rules as everywhere else: plain claims we
 * can stand behind, no statistics we didn't measure, never "AI".
 */
export type ToolSlug = "ats-resume-checker" | "job-description-keyword-finder" | "salary-calculator" | "cover-letter-generator";

export type ToolInfo = {
  slug: ToolSlug;
  /** Short name for cards and nav. */
  name: string;
  /** The page's h1. */
  heading: string;
  /** One line under the h1, and the card blurb. */
  lede: string;
  /** <title> and meta description, written for the search that lands here. */
  metaTitle: string;
  metaDescription: string;
  /** Pastel tint used for the card and icon chip. */
  tint: "mint" | "sky" | "butter" | "lilac";
  steps: { title: string; body: string }[];
  faq: { q: string; a: string }[];
};

export const TOOLS: ToolInfo[] = [
  {
    slug: "ats-resume-checker",
    name: "ATS résumé checker",
    heading: "Free ATS résumé checker",
    lede: "Paste your résumé and see what an applicant tracking system can actually read: your contact details, sections, dates and keywords, with a fix for every problem.",
    metaTitle: "Free ATS Résumé Checker: see what screening software reads",
    metaDescription:
      "Check if your résumé is ATS-friendly in seconds. Paste the text to see which contact details, sections and dates a parser can read, get a content score with every point explained, and match it against a job description. Free, no sign-up, nothing uploaded.",
    tint: "mint",
    steps: [
      { title: "Paste the text", body: "Open your résumé, select all, copy and paste. Add the job description too if you want a keyword match." },
      { title: "We parse it like a screener", body: "The same rules our résumé importer uses pull out your name, contact details, sections and dated roles, and flag layouts that tend to scramble." },
      { title: "Fix what's flagged", body: "Every check says what it found and how to fix it. The content score lists each deduction, so you know exactly where the points went." },
    ],
    faq: [
      { q: "What is an ATS?", a: "An applicant tracking system is the software employers use to collect and sort applications. Before a person reads your résumé, the system usually extracts its text into fields such as name, contact details, job titles, dates and skills, and recruiters then search and filter on those fields." },
      { q: "Is my résumé uploaded anywhere?", a: "No. The check runs entirely in your browser. The text you paste is not sent to a server or stored." },
      { q: "Is this the same score a real ATS gives?", a: "No tool can tell you that, because every employer's system and settings differ, and most don't publish a score at all. This checks the things that commonly break parsing (missing contact details, unusual headings, columns, icon fonts, undated roles) and scores the content with named, explained rules." },
      { q: "Why does it say my résumé has columns?", a: "When text is pasted from a two-column or table layout, lines often contain wide gaps or tabs. Many parsers read those left to right across both columns, mixing them up. A single-column layout is the safest choice." },
      { q: "Can I check a PDF directly?", a: "Paste the text for now: open the PDF, select all, and copy. If the pasted text comes out jumbled, that is a strong sign a screening system will struggle with the file too." },
    ],
  },
  {
    slug: "job-description-keyword-finder",
    name: "Job description keyword finder",
    heading: "Job description keyword finder",
    lede: "Paste a job ad to pull out the skills and terms it screens for, ranked by weight. Add your résumé to see which ones you already cover and which are missing.",
    metaTitle: "Job Description Keyword Finder: find the résumé keywords a job wants",
    metaDescription:
      "Find the keywords in any job description, ranked by how much weight the posting gives them. Compare against your résumé to see matched and missing terms. Free, instant, and runs in your browser.",
    tint: "sky",
    steps: [
      { title: "Paste the job ad", body: "The whole posting works best, including the requirements and responsibilities." },
      { title: "See what it screens for", body: "Terms are weighted by how often they appear, where they appear, and whether they are recognised skills or tools. Filler words, locations and pay words are ignored." },
      { title: "Compare your résumé", body: "Paste your résumé to see which terms you already mention and which are missing. Only add a missing term if it is genuinely true of you." },
    ],
    faq: [
      { q: "How are keywords chosen?", a: "Each term gets a weight from how often it appears, whether it appears early or in a requirements list, and whether it is a recognised skill, tool or qualification. Common words, work-mode words and pay terms are filtered out." },
      { q: "Should I add every missing keyword to my résumé?", a: "No. Add a term only where it is true, and ideally inside a bullet that shows you using it. Listing skills you don't have can get you an interview you can't pass." },
      { q: "Does keyword match guarantee an interview?", a: "No. It helps your résumé get found when recruiters search and filter, but people still decide. Clear, specific results matter as much as matching terms." },
      { q: "Is the text stored?", a: "No. Everything runs in your browser and nothing is sent anywhere." },
    ],
  },
  {
    slug: "salary-calculator",
    name: "Salary calculator",
    heading: "Salary calculator and negotiation script",
    lede: "Get a market range for your role, city and experience, with every step of the working shown, then a six-line script for asking for more.",
    metaTitle: "Salary Calculator & Negotiation Script for Graduates and Early-Career Roles",
    metaDescription:
      "Estimate a fair salary range for your role, city and years of experience in AUD, USD or GBP. See how the number was worked out, get a suggested ask and walk-away point, and a word-for-word negotiation script. Free, no sign-up.",
    tint: "butter",
    steps: [
      { title: "Tell us the role and place", body: "Type a role and a city or country. Add your years of experience, and an offer or target if you have one." },
      { title: "See the range and the working", body: "A base figure for the role family is adjusted for market, city and experience. Each adjustment is listed, along with the assumptions behind it." },
      { title: "Use the script", body: "Six lines you can say or send, in the tone you choose, plus what to do if they say no." },
    ],
    faq: [
      { q: "Where do the numbers come from?", a: "From a published, rule-based model: a base salary for each role family, adjusted for the market and city, then for years of experience. Every step is shown with the result. It is an estimate to anchor your research, not an offer or a survey of live salaries." },
      { q: "Which countries does it cover?", a: "Australia, the United States, the United Kingdom and India, with adjustments for major cities. Elsewhere it falls back to the market for the currency you choose and says so." },
      { q: "What are the ask and walk-away numbers?", a: "The ask is a confident opening figure near the upper part of the range. The walk-away is the lowest figure the model suggests accepting. Both are starting points: adjust them for the benefits, location and growth on offer." },
      { q: "Is this tool free?", a: "Yes. The calculator and the negotiation script are free here and in the Sparr app, with no account needed for this page." },
    ],
  },
  {
    slug: "cover-letter-generator",
    name: "Cover letter generator",
    heading: "Cover letter generator, built from your own lines",
    lede: "Paste the job ad and two or three things you've actually done. You get a short, specific first draft that quotes your strongest matching lines and marks the parts only you can write.",
    metaTitle: "Free Cover Letter Generator from Your Résumé: no clichés, no made-up facts",
    metaDescription:
      "Write a cover letter from your real experience. Paste the job description and your achievements to get a specific first draft that leads with your most relevant results and names the skills the job asks for. Free, private, no sign-up.",
    tint: "lilac",
    steps: [
      { title: "Paste the job and your highlights", body: "Add the job ad, then two or three achievements, one per line. Skills are optional." },
      { title: "We pick your strongest lines", body: "Your highlights are ranked against the posting's keywords, and the most relevant lead the letter. Only skills you listed and the job asks for are named." },
      { title: "Fill in the brackets", body: "Anything only you know, such as why this company, is left as a [bracketed prompt]. Nothing is invented on your behalf." },
    ],
    faq: [
      { q: "Will it make things up?", a: "No. The draft only uses what you type and what the posting says. Where it would need a fact it doesn't have, it leaves a [bracketed prompt] for you to fill in." },
      { q: "How long should a cover letter be?", a: "For most early-career roles, three or four short paragraphs, well under a page. The draft is kept to that length." },
      { q: "Can I use my saved résumé instead?", a: "Yes, in the Sparr app. Pick a résumé and the draft is built from your actual bullets, then linked to the job you're applying for." },
      { q: "Is what I type stored?", a: "No. The letter is assembled in your browser and nothing is sent anywhere." },
    ],
  },
];

export const toolHref = (slug: ToolSlug) => `/tools/${slug}`;
export const getTool = (slug: ToolSlug) => TOOLS.find((t) => t.slug === slug)!;
