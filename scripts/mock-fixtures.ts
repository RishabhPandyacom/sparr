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
  profiles: [{ id: "$USER", full_name: "Maya Okafor", target_role: "Data Analyst", headline: "Analytics graduate" }],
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
    { user_id: "$USER", company: "Northwind Labs", role: "Data Analyst", status: "wishlist", location: "Remote · Sydney", job_url: "https://example.com/jobs/1", updated_at: days(1) },
    { user_id: "$USER", company: "Alder & Finch", role: "Junior Product Designer", status: "wishlist", location: "Melbourne", updated_at: days(4) },
    { user_id: "$USER", company: "Brightside Health", role: "Business Analyst", status: "applied", location: "Sydney", applied_on: days(6).slice(0, 10), updated_at: days(6) },
    { user_id: "$USER", company: "Kite Analytics", role: "Graduate Data Analyst", status: "applied", location: "Hybrid · Perth", applied_on: days(9).slice(0, 10), updated_at: days(9) },
    { user_id: "$USER", company: "Meridian Bank", role: "Risk Analyst", status: "interviewing", location: "Sydney", notes: "Round 2 on Thursday with the credit team.", applied_on: days(15).slice(0, 10), updated_at: days(0) },
    { user_id: "$USER", company: "Fernhill Energy", role: "Analyst, Pricing", status: "interviewing", location: "Adelaide", applied_on: days(18).slice(0, 10), updated_at: days(2) },
    { user_id: "$USER", company: "Tidewater Co.", role: "Data Analyst", status: "offer", location: "Remote", applied_on: days(25).slice(0, 10), updated_at: days(1) },
    { user_id: "$USER", company: "Orbital Foods", role: "Operations Analyst", status: "rejected", location: "Brisbane", applied_on: days(30).slice(0, 10), updated_at: days(10) },
  ],
};

process.stdout.write(JSON.stringify(fixtures));
