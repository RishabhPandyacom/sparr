/**
 * Writes realistic fixtures for scripts/mock-supabase.mjs. Résumés are produced
 * by the app's own deterministic generator, so they look like real user data.
 *
 *   npx tsx scripts/mock-fixtures.ts > /tmp/fixtures.json
 *
 * `$USER` is replaced with the demo user's id by the mock server.
 */
import { generateDocument } from "../src/lib/resume/generate";

const days = (n: number) => new Date(Date.now() - n * 864e5).toISOString();
/** Calendar day `n` days ago (negative = ahead), local to the machine running the harness. */
const ymd = (n: number) => {
  const d = new Date(Date.now() - n * 864e5);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const hoursAhead = (h: number) => new Date(Date.now() + h * 36e5).toISOString();

const NORTHWIND_JD = `Data Analyst
Northwind Labs

Remote (Australia) · $85,000 – $95,000 + super

Northwind Labs builds forecasting tools for independent retailers. We're looking for a Data Analyst to own our customer reporting.

What you'll do
- Write SQL against our Postgres warehouse and build dashboards in Tableau
- Run A/B tests with the product team and explain the results
- Automate recurring reporting in Python

What we're looking for
- Strong SQL and Excel
- Some Python (pandas) or R
- Experience with statistics and experiment design
- Clear written communication with non-technical stakeholders
- Nice to have: dbt, Looker, stakeholder management

Applications close in early ${new Date(Date.now() + 3 * 864e5).toLocaleDateString("en-AU", { month: "long" })}.`;

const MERIDIAN_JD = `Risk Analyst, Credit Portfolio
Meridian Bank · Sydney (hybrid)

You'll join the credit risk team to build portfolio reporting and monitor early-warning indicators.

Responsibilities
- Build and maintain credit risk reporting in SQL and Python
- Partner with credit officers to explain movements in portfolio risk
- Develop data quality checks and document data lineage
- Support regulatory reporting (APRA) with accurate, timely data

About you
- Degree in commerce, statistics, economics or a quantitative field
- Strong SQL; Python or SAS
- Understanding of credit risk concepts (PD, LGD, EAD) is a plus
- Power BI or Tableau
- Attention to detail and confidence presenting to stakeholders`;

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const resume = generateDocument({
  fullName: "Maya Okafor",
  email: "maya@example.com",
  location: "Sydney, NSW",
  targetRole: "Data Analyst",
  seniority: "entry",
  skills: "SQL, Python, Tableau, Excel, A/B testing, Statistics",
  currentCompany: "Kite Analytics",
  degree: "Bachelor of Commerce (Business Analytics)",
  school: "University of Sydney",
  graduationYear: "2025",
  docType: "resume",
  templateSlug: "classic",
});
const cv = generateDocument({
  fullName: "Maya Okafor",
  email: "maya@example.com",
  location: "Sydney, NSW",
  targetRole: "Research Assistant",
  seniority: "entry",
  docType: "cv",
  templateSlug: "academic",
});

const fixtures = {
  profiles: [{ id: "$USER", full_name: "Maya Okafor", target_role: "Data Analyst", headline: "Analytics graduate", onboarded_at: days(20), search_stage: "applying" }],
  resumes: [
    { id: id(1), user_id: "$USER", title: "Data Analyst — 2026", doc_type: "resume", template_slug: "classic", target_role: "Data Analyst", content: resume, is_primary: true, last_score: 78, updated_at: days(1), created_at: days(12) },
    { id: id(2), user_id: "$USER", title: "Research CV", doc_type: "cv", template_slug: "academic", target_role: "Research Assistant", content: cv, last_score: 64, updated_at: days(6), created_at: days(20) },
  ],
  cover_letters: [
    {
      id: id(10), user_id: "$USER", title: "Meridian Bank — Risk Analyst", company_name: "Meridian Bank",
      job_description: "We're hiring a Risk Analyst to build reporting in SQL and Python and partner with credit teams.",
      generated_content: "Dear Hiring Manager,\n\nI'm applying for the Risk Analyst role at Meridian Bank. At Kite Analytics I automated a weekly reporting pipeline in SQL and Python, cutting preparation time from six hours to forty minutes.\n\n[Add one sentence on why Meridian specifically.]\n\nKind regards,\nMaya Okafor",
      updated_at: days(2), created_at: days(2),
    },
  ],
  interview_sessions: [
    { id: id(20), user_id: "$USER", mode: "chat", status: "completed", topic: "Data Analyst — behavioural", difficulty: "medium", total_score: 31, max_score: 40, summary_feedback: "Clear structure throughout. Quantify outcomes more often, especially in your second and fourth answers.", started_at: days(3), completed_at: days(3), created_at: days(3), updated_at: days(3) },
    { id: id(21), user_id: "$USER", mode: "mcq", status: "completed", topic: "SQL fundamentals", difficulty: "easy", total_score: 8, max_score: 10, summary_feedback: "Strong on joins and aggregation; revisit window functions.", started_at: days(5), completed_at: days(5), created_at: days(5), updated_at: days(5) },
    { id: id(22), user_id: "$USER", mode: "coding", status: "in_progress", topic: "Arrays and hashing", difficulty: "medium", time_limit_seconds: 1800, started_at: days(0), created_at: days(0), updated_at: days(0) },
  ],
  interview_questions: [
    { id: id(30), session_id: id(20), sequence_number: 1, question_type: "chat", prompt: "Tell me about a time your analysis changed a decision." },
    { id: id(31), session_id: id(20), sequence_number: 2, question_type: "chat", prompt: "How do you handle a stakeholder who disagrees with your numbers?" },
    { id: id(32), session_id: id(22), sequence_number: 1, question_type: "coding", prompt: "Given an array of integers and a target, return the indices of the two numbers that add up to the target.", language: "javascript", starter_code: "function twoSum(nums, target) {\n  // your code\n}\n" },
  ],
  interview_answers: [
    { question_id: id(30), session_id: id(20), answer_text: "At Kite I noticed a churn spike in one segment, isolated the pricing change as the driver, and the team rolled it back within a week.", ai_feedback: "Good structure. Quantify the outcome: what did the rollback recover?", score: 8 },
    { question_id: id(31), session_id: id(20), answer_text: "I walk them through the method, then invite them to test an assumption with me.", ai_feedback: "Collaborative and calm. Add a concrete example.", score: 7 },
  ],
  notifications: [
    { user_id: "$USER", type: "interview", title: "Round 2 with Meridian Bank on Thursday", body: "Review your feedback from the last practice session before then.", link: "/dashboard/interviews", created_at: days(0) },
    { user_id: "$USER", type: "resume", title: "Your résumé score rose to 78", body: "Two bullets now carry measurable results.", link: "/dashboard/resumes", created_at: days(1) },
    { user_id: "$USER", type: "system", title: "Welcome to Sparr", body: "Start with a career plan to get a readiness score.", is_read: true, created_at: days(14) },
  ],
  applications: [
    { id: id(40), user_id: "$USER", company: "Northwind Labs", role: "Data Analyst", status: "wishlist", location: "Sydney", work_mode: "remote", job_url: "https://example.com/jobs/1", source: "LinkedIn", salary_min: 85000, salary_max: 95000, currency: "AUD", deadline: ymd(-3), priority: 3, tags: ["grad", "sql"], job_description: NORTHWIND_JD, created_at: days(1), updated_at: days(1) },
    { id: id(41), user_id: "$USER", company: "Alder & Finch", role: "Junior Product Designer", status: "wishlist", location: "Melbourne", work_mode: "hybrid", source: "Company site", deadline: ymd(-12), priority: 1, tags: ["design"], created_at: days(4), updated_at: days(4) },
    { id: id(42), user_id: "$USER", company: "Brightside Health", role: "Business Analyst", status: "applied", location: "Sydney", work_mode: "onsite", source: "Seek", salary_min: 80000, salary_max: 90000, currency: "AUD", applied_on: ymd(6), priority: 2, tags: ["health"], resume_id: id(1), created_at: days(8), updated_at: days(6) },
    { id: id(43), user_id: "$USER", company: "Kite Analytics", role: "Graduate Data Analyst", status: "applied", location: "Perth", work_mode: "hybrid", source: "Careers fair", applied_on: ymd(9), priority: 2, tags: ["grad"], created_at: days(10), updated_at: days(9) },
    { id: id(44), user_id: "$USER", company: "Meridian Bank", role: "Risk Analyst", status: "interviewing", location: "Sydney", work_mode: "hybrid", source: "Referral", salary_min: 90000, salary_max: 105000, currency: "AUD", applied_on: ymd(15), priority: 3, tags: ["finance", "sql"], resume_id: id(1), cover_letter_id: id(10), job_url: "https://example.com/jobs/meridian", job_description: MERIDIAN_JD, created_at: days(17), updated_at: days(0) },
    { id: id(45), user_id: "$USER", company: "Fernhill Energy", role: "Analyst, Pricing", status: "interviewing", location: "Adelaide", work_mode: "onsite", source: "LinkedIn", applied_on: ymd(18), priority: 2, tags: ["energy"], created_at: days(20), updated_at: days(2) },
    { id: id(46), user_id: "$USER", company: "Tidewater Co.", role: "Data Analyst", status: "offer", location: "Brisbane", work_mode: "remote", source: "Recruiter", salary_min: 92000, salary_max: 92000, currency: "AUD", applied_on: ymd(25), priority: 3, tags: ["sql"], created_at: days(27), updated_at: days(1) },
    { id: id(47), user_id: "$USER", company: "Orbital Foods", role: "Operations Analyst", status: "rejected", location: "Brisbane", work_mode: "onsite", source: "Seek", applied_on: ymd(30), tags: [], created_at: days(32), updated_at: days(10) },
  ],
  application_events: [
    { user_id: "$USER", application_id: id(44), kind: "created", title: "Added to Wishlist", created_at: days(17), occurs_at: days(17) },
    { user_id: "$USER", application_id: id(44), kind: "status", title: "Moved from Wishlist to Applied", created_at: days(15), occurs_at: days(15) },
    { user_id: "$USER", application_id: id(44), kind: "note", title: "Referral from Priya", body: "Referral from Priya (ex-Kite). She says the team cares most about SQL and explaining numbers to non-analysts.", created_at: days(15), occurs_at: days(15) },
    { user_id: "$USER", application_id: id(44), kind: "interview", title: "Phone screen", body: "Recruiter call. Asked about visa status, notice period and salary expectations.", meta: { format: "phone", with: "Sam, talent team" }, created_at: days(9), occurs_at: days(8) },
    { user_id: "$USER", application_id: id(44), kind: "status", title: "Moved from Applied to Interviewing", created_at: days(8), occurs_at: days(8) },
    { user_id: "$USER", application_id: id(44), kind: "interview", title: "Technical interview", meta: { format: "video", with: "Credit risk team" }, created_at: days(2), occurs_at: hoursAhead(50) },
    { user_id: "$USER", application_id: id(45), kind: "interview", title: "Case study presentation", meta: { format: "onsite" }, created_at: days(2), occurs_at: hoursAhead(24 * 6 + 3) },
    { user_id: "$USER", application_id: id(46), kind: "interview", title: "Final round", body: "Went well. Offer came two days later.", meta: { format: "video" }, created_at: days(6), occurs_at: days(5) },
  ],
  application_tasks: [
    { user_id: "$USER", application_id: id(44), title: "Revise window functions before the technical", due_on: ymd(-1), created_at: days(2) },
    { user_id: "$USER", application_id: id(44), title: "Send thank-you note to Sam", done_at: days(7), created_at: days(8) },
    { user_id: "$USER", application_id: id(43), title: "Follow up with the graduate recruiter", due_on: ymd(1), created_at: days(3) },
    { user_id: "$USER", application_id: id(46), title: "Compare the offer against the salary range", due_on: ymd(0), created_at: days(1) },
    { user_id: "$USER", application_id: null, title: "Ask Priya for a LinkedIn recommendation", created_at: days(1) },
  ],
  application_views: [{ user_id: "$USER", name: "High priority", query: "view=table&priority=3", created_at: days(3) }],
  stories: [
    {
      id: id(60), user_id: "$USER", title: "Automating the weekly stock report", competencies: ["problem-solving", "initiative"],
      situation: "During my internship at Kite Analytics, the operations team's weekly stock report was built by hand every Monday and took most of a day.",
      task: "Nobody had asked me to fix it, but I was the one producing it, and errors were slipping into the Monday meeting.",
      action: "I mapped each step of the spreadsheet, then I rewrote the joins and calculations in SQL and scheduled the query. I ran the new version beside the old one for three weeks and checked every total matched before switching over.",
      result: "The report went from about six hours to 40 minutes, and the operations lead now uses it in her Monday meeting. I learned to prove a change against history before anyone relies on it.",
      updated_at: days(2), created_at: days(9),
    },
    {
      id: id(61), user_id: "$USER", application_id: id(44), title: "Disagreeing with my capstone supervisor", competencies: ["conflict", "communication"],
      situation: "In my final-year capstone, our supervisor wanted us to drop the customer survey and use only sales data.",
      task: "I was responsible for the analysis plan and thought we'd miss why customers were leaving.",
      action: "I asked for ten minutes at our next meeting, laid out what each option could and couldn't tell us, and proposed a two-week pilot of the survey with a clear stop point.",
      result: "[What happened after the pilot? Add the real outcome and what you learned.]",
      updated_at: days(4), created_at: days(6),
    },
    {
      id: id(62), user_id: "$USER", title: "Training new staff at the bookshop", competencies: ["teamwork"],
      situation: "[Where were you, and what was going on?]",
      task: "[What were you responsible for?]",
      action: "I trained 4 new staff on the point-of-sale system. [Add the steps you took.]",
      result: "[What changed because of it?]",
      updated_at: days(10), created_at: days(10),
    },
  ],
  contacts: [
    { id: id(70), user_id: "$USER", name: "Priya Raman", company: "Meridian Bank", title: "Senior Risk Analyst", relationship: "referral", how_met: "Worked together at Kite Analytics", email: "priya@example.com", tags: ["meridian"], created_at: days(40), updated_at: days(3) },
    { id: id(71), user_id: "$USER", name: "Sam Okafor", company: "Meridian Bank", title: "Talent Acquisition Partner", relationship: "recruiter", created_at: days(10), updated_at: days(8) },
    { id: id(72), user_id: "$USER", name: "Dr Helen Moss", company: "University of Sydney", title: "Capstone supervisor", relationship: "mentor", notes: "Happy to be a referee. Prefers email.", created_at: days(120), updated_at: days(60) },
    { id: id(73), user_id: "$USER", name: "Jordan Lee", company: "Fernhill Energy", title: "Pricing Analyst", relationship: "alumni", how_met: "Alumni mixer, March", linkedin_url: "https://www.linkedin.com/in/example", created_at: days(20), updated_at: days(20) },
    { id: id(74), user_id: "$USER", name: "Mia Chen", company: "Tidewater Co.", title: "Recruiter", relationship: "recruiter", follow_up_on: ymd(-2), created_at: days(14), updated_at: days(4) },
  ],
  contact_touches: [
    { user_id: "$USER", contact_id: id(70), application_id: id(44), kind: "coffee", direction: "out", summary: "Coffee near Wynyard. She offered to refer me for the risk role.", occurs_on: ymd(16), created_at: days(16) },
    { user_id: "$USER", contact_id: id(70), application_id: id(44), kind: "referral_ask", direction: "out", summary: "Sent CV and a two-line blurb for the referral.", occurs_on: ymd(15), created_at: days(15) },
    { user_id: "$USER", contact_id: id(70), kind: "message", direction: "in", summary: "Referral submitted. Wished me luck.", occurs_on: ymd(14), created_at: days(14) },
    { user_id: "$USER", contact_id: id(71), application_id: id(44), kind: "call", direction: "in", summary: "Phone screen. Notice period, visa, salary range.", occurs_on: ymd(8), created_at: days(8) },
    { user_id: "$USER", contact_id: id(72), kind: "email", direction: "out", summary: "Asked if she'd be a referee.", occurs_on: ymd(62), created_at: days(62) },
    { user_id: "$USER", contact_id: id(72), kind: "email", direction: "in", summary: "Yes, happy to.", occurs_on: ymd(60), created_at: days(60) },
    { user_id: "$USER", contact_id: id(74), application_id: id(46), kind: "call", direction: "in", summary: "Verbal offer. Written offer to follow.", occurs_on: ymd(4), created_at: days(4) },
  ],
  application_contacts: [
    { user_id: "$USER", application_id: id(44), contact_id: id(70), role: "referrer", created_at: days(15) },
    { user_id: "$USER", application_id: id(44), contact_id: id(71), role: "recruiter", created_at: days(8) },
    { user_id: "$USER", application_id: id(46), contact_id: id(74), role: "recruiter", created_at: days(4) },
  ],
  offers: [
    { id: id(80), user_id: "$USER", application_id: id(46), company: "Tidewater Co.", role: "Data Analyst", currency: "AUD", base_salary: 92000, bonus: 4000, benefits_value: 10580, pto_days: 20, work_mode: "remote", decide_by: ymd(-5), status: "pending", ratings: { growth: 3, team: 4, mission: 3, flexibility: 5, stability: 4, commute: 5 }, created_at: days(4), updated_at: days(1) },
  ],
  practice_attempts: [
    { user_id: "$USER", question_id: "prob-1", question_text: "Tell me about a complex problem you solved. How did you approach it?", competency: "problem-solving", mode: "typed", answer_text: "At my café job the weekly roster kept clashing with uni timetables, so I rebuilt it in a shared sheet and it mostly worked.", score: 58, metrics: { words: 96 }, created_at: days(3) },
    { user_id: "$USER", question_id: "prob-1", question_text: "Tell me about a complex problem you solved. How did you approach it?", competency: "problem-solving", mode: "spoken", answer_text: "When I was on the café roster, my task was to stop shift clashes. I built a shared availability sheet, asked everyone to update it by Thursday, and cut last-minute swaps from about six a week to one.", duration_seconds: 84, score: 74, metrics: { words: 190, wpm: 136 }, created_at: days(1) },
  ],
  cohorts: [
    { id: id(90), name: "Business Analytics 2027", school: "University of Sydney", invite_code: "SYDNEY27", created_by: "$USER", created_at: days(40) },
  ],
  cohort_members: [
    { id: id(95), cohort_id: id(90), user_id: "$USER", role: "admin", share_progress: false, joined_at: days(40) },
    { id: id(96), cohort_id: id(90), user_id: id(911), role: "member", share_progress: true, joined_at: days(30) },
    { id: id(97), cohort_id: id(90), user_id: id(912), role: "member", share_progress: true, joined_at: days(29) },
    { id: id(98), cohort_id: id(90), user_id: id(913), role: "member", share_progress: true, joined_at: days(28) },
    { id: id(99), cohort_id: id(90), user_id: id(914), role: "member", share_progress: true, joined_at: days(27) },
    { id: id(100), cohort_id: id(90), user_id: id(915), role: "member", share_progress: true, joined_at: days(26) },
    { id: id(101), cohort_id: id(90), user_id: id(916), role: "member", share_progress: false, joined_at: days(25) },
  ],
  cohort_snapshots: [
    { cohort_id: id(90), user_id: id(911), display_name: "Ben Ito", wishlist: 3, applied: 5, interviewing: 2, offer: 1, rejected: 0, accepted: 1, interviews_30d: 3, practice_30d: 6, last_active_on: ymd(1), created_at: days(2), updated_at: days(1) },
    { cohort_id: id(90), user_id: id(912), display_name: "Cleo Park", wishlist: 0, applied: 0, interviewing: 0, offer: 0, rejected: 0, accepted: 0, interviews_30d: 0, practice_30d: 0, last_active_on: ymd(40), created_at: days(2), updated_at: days(1) },
    { cohort_id: id(90), user_id: id(913), display_name: "Dev Patel", wishlist: 2, applied: 8, interviewing: 3, offer: 0, rejected: 2, accepted: 0, interviews_30d: 9, practice_30d: 4, last_active_on: ymd(0), created_at: days(2), updated_at: days(1) },
    { cohort_id: id(90), user_id: id(914), display_name: "Elif Kaya", wishlist: 1, applied: 6, interviewing: 1, offer: 1, rejected: 1, accepted: 0, interviews_30d: 3, practice_30d: 2, last_active_on: ymd(2), created_at: days(2), updated_at: days(1) },
    { cohort_id: id(90), user_id: id(915), display_name: "Farah Noor", wishlist: 4, applied: 4, interviewing: 0, offer: 0, rejected: 1, accepted: 0, interviews_30d: 5, practice_30d: 1, last_active_on: ymd(3), created_at: days(2), updated_at: days(1) },
  ],
};

process.stdout.write(JSON.stringify(fixtures));
