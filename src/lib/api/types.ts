/** Shapes returned by the Sparr Python API (backend/app). */

export type Currency = "AUD" | "USD" | "GBP";
export type Strategy = "collaborative" | "data_driven" | "assertive" | "flexible";
export type AppStatus = "wishlist" | "applied" | "interviewing" | "offer" | "rejected";

export type ResumeData = {
  target_role: string;
  key_skills: string;
  experience: string;
  years_experience: number;
  job_description: string | null;
};

export type SalaryData = {
  current_offer: number | null;
  target_salary: number;
  location: string;
  currency: Currency;
  strategy: Strategy;
};

export type ReadinessCheck = {
  id: string;
  label: string;
  points: number;
  max_points: number;
  passed: boolean;
  detail: string;
  tip: string | null;
  assessed: boolean;
};

export type Readiness = {
  score: number;
  band: string;
  role_family: string;
  role_matched: boolean;
  checks: ReadinessCheck[];
  matched_skills: string[];
  missing_skills: string[];
  jd_keywords_missing: string[];
};

export type SalaryEstimate = {
  currency: Currency;
  low: number;
  mid: number;
  high: number;
  recommended_ask: number;
  walk_away: number;
  market: string;
  role_family: string;
  target_position: "below" | "within" | "above" | null;
  target_comment: string | null;
  offer_position: "below" | "within" | "above" | null;
  offer_comment: string | null;
  breakdown: { label: string; value: string; effect: string }[];
  assumptions: string[];
};

export type NegotiationScript = {
  style: Strategy;
  style_label: string;
  lines: string[];
  tips: string[];
  if_they_say_no: string[];
};

export type PlanStep = {
  id: string;
  title: string;
  why: string;
  horizon: string;
  priority: "high" | "medium" | "low";
  href: string;
  est_minutes: number;
  order: number;
};

export type GeneratedPlan = {
  method: "rule-based";
  headline: string;
  band: string;
  readiness: Readiness;
  salary: SalaryEstimate;
  script: NegotiationScript;
  steps: PlanStep[];
  disclaimer: string;
};

export type CareerPlan = {
  id: string;
  user_id: string;
  title: string;
  status: "draft" | "complete";
  current_step: 1 | 2 | 3;
  resume_data: Partial<ResumeData>;
  salary_data: Partial<SalaryData>;
  plan: GeneratedPlan | null;
  readiness_score: number | null;
  created_at: string;
  updated_at: string;
};

export type WorkMode = "onsite" | "hybrid" | "remote";

export type Application = {
  id: string;
  company: string;
  role: string;
  status: AppStatus;
  job_url: string | null;
  location: string | null;
  notes: string | null;
  applied_on: string | null;
  job_description: string | null;
  work_mode: WorkMode | null;
  source: string | null;
  salary_min: number | null;
  salary_max: number | null;
  currency: string | null;
  deadline: string | null;
  /** 0 none · 1 low · 2 medium · 3 high */
  priority: number;
  tags: string[];
  resume_id: string | null;
  cover_letter_id: string | null;
  created_at: string;
  updated_at: string;
};

export type JobEventKind = "created" | "status" | "note" | "interview" | "task" | "edit";

export type JobEvent = {
  id: string;
  application_id: string;
  kind: JobEventKind;
  title: string;
  body: string | null;
  occurs_at: string;
  meta: Record<string, unknown>;
  created_at: string;
};

export type JobTask = {
  id: string;
  application_id: string | null;
  title: string;
  due_on: string | null;
  done_at: string | null;
  created_at: string;
  updated_at: string;
};

export type JobRef = { id: string; company: string; role: string; status: AppStatus };

export type JobDetail = { application: Application; events: JobEvent[]; tasks: JobTask[] };

export type Agenda = {
  interviews: (JobEvent & { job: JobRef | null })[];
  tasks: (JobTask & { job: JobRef | null })[];
  deadlines: { date: string; job: JobRef }[];
};

export type SavedView = { id: string; name: string; query: string; created_at: string };

// ── Interview lab (phase 5) ─────────────────────────────────────────────────

export type StoryRow = {
  id: string;
  user_id: string;
  application_id: string | null;
  title: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  competencies: import("@/lib/interview/bank").CompetencyId[];
  created_at: string;
  updated_at: string;
};

export type PracticeAttempt = {
  id: string;
  application_id: string | null;
  story_id: string | null;
  question_id: string;
  question_text: string;
  competency: import("@/lib/interview/bank").CompetencyId | null;
  mode: "typed" | "spoken";
  answer_text: string;
  duration_seconds: number | null;
  score: number;
  metrics: Record<string, unknown>;
  created_at: string;
};

// ── Network, offers, insights (phase 6) ─────────────────────────────────────

export type Relationship = import("@/lib/network/contacts").Relationship;
export type TouchKind = import("@/lib/network/contacts").TouchKind;
export type LinkRole = "referrer" | "recruiter" | "hiring_manager" | "interviewer" | "other";

export type Contact = {
  id: string;
  name: string;
  company: string | null;
  title: string | null;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  relationship: Relationship;
  how_met: string | null;
  cadence_days: number | null;
  follow_up_on: string | null;
  notes: string | null;
  tags: string[];
  archived: boolean;
  created_at: string;
  updated_at: string;
};

export type ContactTouch = {
  id: string;
  contact_id: string;
  application_id: string | null;
  kind: TouchKind;
  direction: "out" | "in" | null;
  summary: string;
  occurs_on: string;
  created_at: string;
};

export type ContactLink = { application_id: string; contact_id: string; role: LinkRole; created_at: string };

export type Network = { contacts: Contact[]; touches: ContactTouch[]; links: ContactLink[] };

export type ContactDetail = { contact: Contact; touches: ContactTouch[]; links: ContactLink[] };

export type JobContact = ContactLink & { contact: Contact };

export type Offer = import("@/lib/offers/compare").OfferLike & {
  application_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type InsightsData = {
  applications: {
    id: string;
    company: string;
    role: string;
    status: AppStatus;
    source: string | null;
    applied_on: string | null;
    created_at: string;
    updated_at: string;
  }[];
  events: { application_id: string; kind: string; occurs_at: string; meta: Record<string, unknown> | null }[];
  touches: { occurs_on: string; kind: string }[];
  practice: string[];
  open_tasks: { due_on: string | null }[];
};

// ── Campus & platform (phase 7) ─────────────────────────────────────────────

export type SearchStage = "exploring" | "applying" | "interviewing" | "deciding";

export type Me = {
  id: string;
  email: string | null;
  full_name: string;
  target_role: string | null;
  headline: string | null;
  onboarded_at: string | null;
  search_stage: SearchStage | null;
};

export type ReminderPrefs = { daily_digest: boolean; lead_days: number; include_followups: boolean };

export type ReferralInfo = { code: string; joined: number };

export type ProfileLinkRow = { label: string; url: string };

/** The editor's copy of the owner's public profile. */
export type PublicProfileRow = {
  slug: string;
  display_name: string;
  headline: string | null;
  about: string | null;
  location: string | null;
  skills: string[];
  links: ProfileLinkRow[];
  resume_id: string | null;
  is_public: boolean;
  indexable: boolean;
};

/** What /p/<slug> shows: the owner's id is never part of it. */
export type PublicProfileView = {
  slug: string;
  display_name: string;
  headline: string | null;
  about: string | null;
  location: string | null;
  skills: string[];
  links: ProfileLinkRow[];
  resume_slug: string | null;
  indexable: boolean;
};

export type CohortRow = {
  id: string;
  name: string;
  school: string | null;
  role: "admin" | "member";
  share_progress: boolean;
  joined_at: string | null;
  /** Present for admins only. */
  invite_code?: string;
};

export type CohortReport = {
  cohort: { id: string; name: string; school: string | null; invite_code: string };
  member_count: number;
  sharing_count: number;
  snapshots: import("@/lib/cohort/report").Snapshot[];
  members: import("@/lib/cohort/report").ReportMember[];
};

/** What an admin can see about you while you share: the same counts, nothing more. */
export type MySnapshot = Omit<import("@/lib/cohort/report").Snapshot, "member_id"> & { cohort_id: string };
