/**
 * The interview question bank: behavioural questions grouped by the
 * competency they test, role questions for every role family in the résumé
 * library, and questions to ask the interviewer.
 *
 * Plain data, no randomness at import. Anything that picks from it does so
 * with a seed, so a session always shows the same questions.
 */

export type CompetencyId =
  | "motivation"
  | "teamwork"
  | "leadership"
  | "conflict"
  | "failure"
  | "problem-solving"
  | "initiative"
  | "communication"
  | "prioritisation"
  | "adaptability"
  | "customer";

export type Competency = {
  id: CompetencyId;
  label: string;
  /** What an interviewer is listening for, shown as coaching. */
  listenFor: string[];
  /** Words in a story or posting that suggest this competency. */
  signals: string[];
};

export type QuestionKind = "behavioural" | "role" | "motivation";

export type Question = {
  id: string;
  text: string;
  kind: QuestionKind;
  competency?: CompetencyId;
  /** Role family id from the résumé library, for role questions. */
  family?: string;
  /** Terms a strong answer usually touches on. */
  listenFor: string[];
};

export const COMPETENCIES: Competency[] = [
  {
    id: "motivation",
    label: "Motivation & fit",
    listenFor: ["a specific reason tied to this role", "what you've done that led you here", "what you want to learn next"],
    signals: ["passion", "mission", "why", "values", "curious", "motivated"],
  },
  {
    id: "teamwork",
    label: "Teamwork",
    listenFor: ["your role in the group", "how you supported others", "what the team achieved"],
    signals: ["team", "teams", "collaborat", "together", "group", "peers", "cross-functional", "colleagues"],
  },
  {
    id: "leadership",
    label: "Leadership",
    listenFor: ["a decision you made", "how you brought people with you", "what changed because you led"],
    signals: ["lead", "led", "leader", "mentor", "coach", "captain", "president", "organis", "organiz", "own"],
  },
  {
    id: "conflict",
    label: "Handling conflict",
    listenFor: ["the other person's view, stated fairly", "how you raised it", "the resolution and the relationship after"],
    signals: ["conflict", "disagree", "disagreement", "difficult", "tension", "pushback", "negotiat", "stakeholder"],
  },
  {
    id: "failure",
    label: "Learning from failure",
    listenFor: ["a real mistake, owned", "what you did about it", "what you do differently now"],
    signals: ["mistake", "fail", "failed", "failure", "wrong", "missed", "learn", "feedback", "growth"],
  },
  {
    id: "problem-solving",
    label: "Problem solving",
    listenFor: ["how you broke the problem down", "the options you weighed", "evidence it worked"],
    signals: ["problem", "solve", "analys", "analyz", "debug", "root cause", "investigat", "data", "complex", "solution"],
  },
  {
    id: "initiative",
    label: "Initiative",
    listenFor: ["something no one asked you to do", "why you saw the need", "what it led to"],
    signals: ["initiative", "proactive", "self-starter", "started", "founded", "launched", "improve", "volunteer", "autonom"],
  },
  {
    id: "communication",
    label: "Communication",
    listenFor: ["who the audience was", "how you adapted the message", "how you knew it landed"],
    signals: ["communicat", "present", "explain", "writing", "written", "verbal", "stakeholders", "audience", "report"],
  },
  {
    id: "prioritisation",
    label: "Prioritising under pressure",
    listenFor: ["what competed for your time", "how you decided", "what you let go and why"],
    signals: ["deadline", "deadlines", "pressure", "fast-paced", "fast paced", "priorit", "multiple", "juggle", "time management", "competing"],
  },
  {
    id: "adaptability",
    label: "Adapting to change",
    listenFor: ["what changed", "how quickly you adjusted", "what you learned to do it"],
    signals: ["change", "ambigu", "adapt", "flexib", "learn quickly", "evolving", "startup", "uncertain", "pivot"],
  },
  {
    id: "customer",
    label: "Customer focus",
    listenFor: ["who the customer or user was", "how you found out what they needed", "the difference it made to them"],
    signals: ["customer", "client", "user", "users", "patient", "student", "service", "experience", "satisfaction"],
  },
];

const B = (id: string, competency: CompetencyId, text: string, kind: QuestionKind = "behavioural"): Question => ({
  id,
  text,
  kind,
  competency,
  listenFor: COMPETENCIES.find((c) => c.id === competency)!.listenFor,
});

export const BEHAVIOURAL: Question[] = [
  B("mot-1", "motivation", "Tell me about yourself.", "motivation"),
  B("mot-2", "motivation", "Why do you want this role?", "motivation"),
  B("mot-3", "motivation", "Why this company, and why now?", "motivation"),
  B("mot-4", "motivation", "Where do you want to be in two or three years?", "motivation"),
  B("team-1", "teamwork", "Tell me about a time you worked in a team to deliver something difficult."),
  B("team-2", "teamwork", "Describe a time a teammate was struggling. What did you do?"),
  B("team-3", "teamwork", "Tell me about a group project that didn't go to plan. What was your part in getting it back on track?"),
  B("team-4", "teamwork", "Give an example of working with people whose skills were very different from yours."),
  B("lead-1", "leadership", "Tell me about a time you led a group, formally or not."),
  B("lead-2", "leadership", "Describe a decision you had to make that not everyone agreed with."),
  B("lead-3", "leadership", "Tell me about a time you helped someone else improve."),
  B("lead-4", "leadership", "Give an example of taking ownership of something that wasn't strictly your job."),
  B("conf-1", "conflict", "Tell me about a time you disagreed with a colleague or manager. How did you handle it?"),
  B("conf-2", "conflict", "Describe a time you had to work with someone you found difficult."),
  B("conf-3", "conflict", "Tell me about a time you had to push back on a request."),
  B("conf-4", "conflict", "Give an example of a time you had to deliver news someone didn't want to hear."),
  B("fail-1", "failure", "Tell me about a mistake you made. What happened next?"),
  B("fail-2", "failure", "Describe a time you missed a deadline or a goal."),
  B("fail-3", "failure", "Tell me about the most useful piece of critical feedback you've received."),
  B("fail-4", "failure", "What's something you tried that didn't work, and what did you learn?"),
  B("prob-1", "problem-solving", "Tell me about a complex problem you solved. How did you approach it?"),
  B("prob-2", "problem-solving", "Describe a time you had to make a decision without all the information."),
  B("prob-3", "problem-solving", "Tell me about a time you used data to change someone's mind."),
  B("prob-4", "problem-solving", "Describe a time you found the root cause of something others had worked around."),
  B("init-1", "initiative", "Tell me about something you improved without being asked."),
  B("init-2", "initiative", "Describe a time you spotted a problem before anyone else did."),
  B("init-3", "initiative", "Tell me about a project you started yourself."),
  B("init-4", "initiative", "Give an example of going beyond what was expected of you."),
  B("comm-1", "communication", "Tell me about a time you had to explain something complicated to someone without your background."),
  B("comm-2", "communication", "Describe a presentation or piece of writing you're proud of."),
  B("comm-3", "communication", "Tell me about a time a misunderstanding caused a problem. What did you change?"),
  B("comm-4", "communication", "How do you keep people updated on work that's taking longer than expected?"),
  B("prio-1", "prioritisation", "Tell me about a time you had several deadlines at once. How did you decide what came first?"),
  B("prio-2", "prioritisation", "Describe a time you had to deliver under real time pressure."),
  B("prio-3", "prioritisation", "Tell me about a time you had to say no to something, or drop it, to get something more important done."),
  B("prio-4", "prioritisation", "How do you organise your week when everything feels urgent?"),
  B("adapt-1", "adaptability", "Tell me about a time plans changed at the last minute."),
  B("adapt-2", "adaptability", "Describe a time you had to learn something new quickly to get a job done."),
  B("adapt-3", "adaptability", "Tell me about working on something where the goal wasn't clear."),
  B("adapt-4", "adaptability", "Describe the biggest change you've had to adjust to at work or study."),
  B("cust-1", "customer", "Tell me about a time you went out of your way for a customer, client or user."),
  B("cust-2", "customer", "Describe a time you dealt with an unhappy customer or stakeholder."),
  B("cust-3", "customer", "Tell me about a time you found out what users really needed, rather than what they asked for."),
  B("cust-4", "customer", "Give an example of feedback from a customer or user that changed what you did."),
];

/** Role questions: four per role family, written for early-career candidates. */
const ROLE_TEXT: Record<string, { text: string; listenFor: string[] }[]> = {
  software: [
    { text: "Walk me through a project you built end to end. What would you change now?", listenFor: ["architecture", "trade-offs", "testing", "what you'd change"] },
    { text: "How would you design a URL shortener? Start simple and tell me where it breaks.", listenFor: ["data model", "unique ids", "caching", "scale"] },
    { text: "Tell me about a bug that took you a long time to find. How did you track it down?", listenFor: ["reproduction", "narrowing down", "root cause", "prevention"] },
    { text: "How do you decide what to test, and how much?", listenFor: ["unit vs integration", "risk", "edge cases", "confidence"] },
  ],
  frontend: [
    { text: "How would you make a slow page load faster? Where would you look first?", listenFor: ["measure first", "bundle size", "images", "caching", "Core Web Vitals"] },
    { text: "How do you make a custom component accessible, say a dropdown?", listenFor: ["keyboard", "focus", "ARIA roles", "screen readers"] },
    { text: "When would you reach for global state instead of component state?", listenFor: ["shared data", "server state", "prop drilling", "trade-offs"] },
    { text: "Tell me about a UI you built that you're proud of, and how you worked with design on it.", listenFor: ["design collaboration", "responsive", "edge cases", "polish"] },
  ],
  mobile: [
    { text: "How do you handle an app that must work offline and sync later?", listenFor: ["local storage", "conflict resolution", "retries", "user feedback"] },
    { text: "What makes a mobile app feel slow, and how would you find out?", listenFor: ["profiling", "main thread", "list rendering", "images"] },
    { text: "Tell me about an app you shipped. How did you test it across devices?", listenFor: ["device matrix", "automation", "beta testing"] },
    { text: "How do you approach app permissions and user privacy?", listenFor: ["ask in context", "least privilege", "explain why"] },
  ],
  devops: [
    { text: "Walk me through what happens between a merged pull request and code running in production.", listenFor: ["CI", "build", "tests", "deploy strategy", "rollback"] },
    { text: "A service is down at 2am. What do you do in the first fifteen minutes?", listenFor: ["triage", "communication", "rollback", "logs and metrics"] },
    { text: "How would you containerise an app that currently runs on one server?", listenFor: ["Dockerfile", "config", "secrets", "health checks"] },
    { text: "What would you monitor for a web API, and what would page someone?", listenFor: ["latency", "error rate", "saturation", "alert fatigue"] },
  ],
  "data-science": [
    { text: "Walk me through a model you built. How did you know it was good enough?", listenFor: ["baseline", "validation", "metrics", "business impact"] },
    { text: "How would you explain overfitting to a non-technical manager?", listenFor: ["plain analogy", "train vs test", "how to prevent"] },
    { text: "Your A/B test shows a 2% lift. What do you check before you trust it?", listenFor: ["sample size", "significance", "novelty effect", "segments"] },
    { text: "How do you handle missing or messy data?", listenFor: ["understand why", "imputation", "document assumptions", "impact"] },
  ],
  "data-analyst": [
    { text: "Tell me about an analysis that changed a decision. What did you find?", listenFor: ["question", "data", "insight", "action taken"] },
    { text: "Write the SQL, out loud, to find each customer's most recent order.", listenFor: ["window function or subquery", "joins", "ties", "nulls"] },
    { text: "A dashboard number suddenly drops 30%. How do you investigate?", listenFor: ["check the data first", "definitions", "segments", "communicate"] },
    { text: "How do you decide which chart to use?", listenFor: ["the question asked", "audience", "comparison vs trend", "simplicity"] },
  ],
  "data-engineer": [
    { text: "How would you design a daily pipeline that loads sales data into a warehouse?", listenFor: ["extract", "idempotency", "incremental loads", "monitoring"] },
    { text: "What's the difference between batch and streaming, and when would you choose each?", listenFor: ["latency needs", "cost", "complexity"] },
    { text: "How do you make sure data is correct before people use it?", listenFor: ["tests", "schema checks", "freshness", "alerts"] },
    { text: "Tell me about a pipeline you built or fixed. What broke and why?", listenFor: ["failure mode", "root cause", "prevention"] },
  ],
  security: [
    { text: "How would you explain phishing risk to a non-technical team?", listenFor: ["real examples", "what to do", "reporting"] },
    { text: "Walk me through how you would investigate a suspicious login alert.", listenFor: ["context", "logs", "containment", "escalation"] },
    { text: "What are the most common web application vulnerabilities, and how do you prevent one of them?", listenFor: ["injection", "auth", "XSS", "concrete fix"] },
    { text: "Tell me about a security project or lab you've done.", listenFor: ["tools", "method", "findings"] },
  ],
  qa: [
    { text: "How would you test a login form?", listenFor: ["happy path", "edge cases", "security", "accessibility"] },
    { text: "What would you automate first in a product with no tests?", listenFor: ["risk", "critical paths", "flakiness", "maintenance"] },
    { text: "Tell me about a bug you found that others missed.", listenFor: ["how you found it", "impact", "how you reported it"] },
    { text: "How do you write a bug report a developer can act on?", listenFor: ["steps to reproduce", "expected vs actual", "evidence", "severity"] },
  ],
  product: [
    { text: "Pick a product you use every day. What would you improve and how would you know it worked?", listenFor: ["user problem", "prioritisation", "metric", "experiment"] },
    { text: "How do you decide what to build next when everyone wants something different?", listenFor: ["impact vs effort", "evidence", "saying no", "alignment"] },
    { text: "A key metric dropped last week. Walk me through how you'd find out why.", listenFor: ["data checks", "segments", "recent changes", "hypotheses"] },
    { text: "Tell me about a time you talked to users and it changed your plan.", listenFor: ["how you asked", "what you heard", "what changed"] },
  ],
  design: [
    { text: "Walk me through a project in your portfolio, from problem to final design.", listenFor: ["research", "iterations", "constraints", "outcome"] },
    { text: "How do you handle feedback you disagree with on your design?", listenFor: ["understand the concern", "evidence", "testing"] },
    { text: "How do you make sure a design works for people with disabilities?", listenFor: ["contrast", "keyboard", "screen readers", "testing with users"] },
    { text: "How would you redesign the checkout of an online shop with a high drop-off rate?", listenFor: ["find where they drop", "research", "hypotheses", "measure"] },
  ],
  marketing: [
    { text: "Tell me about a campaign you ran or contributed to. How did you measure it?", listenFor: ["goal", "audience", "channels", "results"] },
    { text: "We have a small budget to launch a new product. Where would you spend it?", listenFor: ["audience", "channel fit", "testing", "measurement"] },
    { text: "How would you decide whether a social post did well?", listenFor: ["the goal first", "engagement vs reach", "conversions", "benchmarks"] },
    { text: "Tell me about a brand you think markets well, and why.", listenFor: ["specific examples", "positioning", "audience"] },
  ],
  sales: [
    { text: "Sell me something you use every day.", listenFor: ["questions first", "needs", "benefits not features", "close"] },
    { text: "How do you handle a prospect who says it's too expensive?", listenFor: ["understand the objection", "value", "options"] },
    { text: "Tell me about a time you persuaded someone to change their mind.", listenFor: ["their view", "your evidence", "outcome"] },
    { text: "How do you organise your outreach when you have hundreds of leads?", listenFor: ["prioritising", "cadence", "tracking", "personalising"] },
  ],
  customer: [
    { text: "A customer is angry about a problem that wasn't your fault. What do you do?", listenFor: ["listen", "empathy", "ownership", "follow-up"] },
    { text: "Tell me about a time you turned a complaint into a good outcome.", listenFor: ["the issue", "your actions", "the result"] },
    { text: "How do you handle a queue when every ticket is urgent?", listenFor: ["triage", "communication", "escalation"] },
    { text: "What would you do if you noticed the same complaint coming up again and again?", listenFor: ["patterns", "raising it", "fixing the cause"] },
  ],
  finance: [
    { text: "Walk me through the three financial statements and how they connect.", listenFor: ["income statement", "balance sheet", "cash flow", "links"] },
    { text: "How would you value a small business?", listenFor: ["methods", "assumptions", "comparables", "sanity checks"] },
    { text: "Tell me about a spreadsheet model you built. How did you check it?", listenFor: ["structure", "assumptions", "checks", "errors found"] },
    { text: "What's a recent market or economic story you followed, and why did it matter?", listenFor: ["specific story", "impact", "your view"] },
  ],
  consulting: [
    { text: "Estimate how many coffees are sold in your city each day.", listenFor: ["structure", "stated assumptions", "sanity check"] },
    { text: "A client's profits are falling. How would you structure the problem?", listenFor: ["revenue vs costs", "segments", "hypotheses", "data needed"] },
    { text: "Tell me about a time you had to get up to speed on an unfamiliar topic fast.", listenFor: ["method", "sources", "what you delivered"] },
    { text: "How would you present a recommendation the client won't like?", listenFor: ["evidence", "lead with the answer", "options", "empathy"] },
  ],
  operations: [
    { text: "Tell me about a process you made faster or more reliable.", listenFor: ["before", "what you changed", "measured result"] },
    { text: "How would you find the bottleneck in a process?", listenFor: ["map it", "measure", "root cause", "test a fix"] },
    { text: "A supplier tells you an order will be two weeks late. What do you do?", listenFor: ["impact", "options", "communication", "prevention"] },
    { text: "How do you keep track of many moving parts at once?", listenFor: ["system or tool", "check-ins", "risks"] },
  ],
  hr: [
    { text: "How would you make an interview process fairer?", listenFor: ["structured questions", "scoring", "diverse panels", "bias"] },
    { text: "An employee comes to you with a complaint about their manager. What do you do?", listenFor: ["listen", "confidentiality", "policy", "follow-up"] },
    { text: "What makes a good first week for a new hire?", listenFor: ["preparation", "people", "early wins"] },
    { text: "Tell me about a time you handled sensitive information.", listenFor: ["discretion", "process"] },
  ],
  project: [
    { text: "Tell me about a project you kept on track. What nearly derailed it?", listenFor: ["plan", "risks", "how you responded", "outcome"] },
    { text: "Scope keeps growing on your project. What do you do?", listenFor: ["impact", "trade-offs", "stakeholders", "change control"] },
    { text: "How do you report status when a project is behind?", listenFor: ["early", "honest", "options", "plan"] },
    { text: "Agile or waterfall: when would you use each?", listenFor: ["uncertainty", "fixed requirements", "feedback loops"] },
  ],
  education: [
    { text: "Tell me about a lesson that didn't go well. What did you change?", listenFor: ["reflection", "adjustment", "result"] },
    { text: "How do you support a student who is falling behind?", listenFor: ["find the cause", "differentiation", "communication with families"] },
    { text: "How do you know your students have learned something?", listenFor: ["formative assessment", "evidence", "adjusting"] },
    { text: "How do you manage a disruptive class?", listenFor: ["expectations", "consistency", "relationships"] },
  ],
  healthcare: [
    { text: "Tell me about a time you had to prioritise patients or tasks under pressure.", listenFor: ["triage", "safety", "communication"] },
    { text: "How do you communicate with a patient who is anxious or upset?", listenFor: ["listening", "plain language", "empathy", "checking understanding"] },
    { text: "What would you do if you noticed a colleague making an unsafe decision?", listenFor: ["patient safety first", "speak up", "escalation"] },
    { text: "Tell me about a clinical placement experience that taught you something.", listenFor: ["specific situation", "reflection", "what you do now"] },
  ],
  research: [
    { text: "Walk me through your research project: the question, method and what you found.", listenFor: ["clear question", "method choice", "limitations", "findings"] },
    { text: "Tell me about a time your results didn't support your hypothesis.", listenFor: ["checking for errors", "interpretation", "next steps"] },
    { text: "How do you make your work reproducible?", listenFor: ["documentation", "version control", "data management"] },
    { text: "Explain your research to someone outside your field in one minute.", listenFor: ["plain language", "why it matters"] },
  ],
  legal: [
    { text: "Tell me about a piece of legal research you did. How did you find the answer?", listenFor: ["sources", "method", "conclusion"] },
    { text: "How do you manage a heavy workload with fixed court or client deadlines?", listenFor: ["planning", "prioritising", "asking for help"] },
    { text: "Explain a recent legal development you followed, and its practical effect.", listenFor: ["specific development", "impact", "your view"] },
    { text: "How would you explain a complex legal issue to a client?", listenFor: ["plain language", "options", "risks"] },
  ],
  writing: [
    { text: "Walk me through how you take a piece from brief to published.", listenFor: ["research", "structure", "editing", "feedback"] },
    { text: "How do you write for an audience you don't know well?", listenFor: ["research", "tone", "testing"] },
    { text: "Tell me about an edit that made a piece much better.", listenFor: ["what changed", "why", "result"] },
    { text: "How do you handle a tight deadline and heavy edits?", listenFor: ["prioritising", "communication", "quality"] },
  ],
  generalist: [
    { text: "What part of this job do you think you'd find hardest, and how would you prepare?", listenFor: ["honest", "specific", "a plan"] },
    { text: "Tell me about something you learned on your own recently.", listenFor: ["what", "how", "what you did with it"] },
    { text: "How do you organise your work day?", listenFor: ["system", "priorities", "flexibility"] },
    { text: "What would your last manager or tutor say is your biggest strength?", listenFor: ["specific strength", "example"] },
  ],
};

export const ROLE_QUESTIONS: Question[] = Object.entries(ROLE_TEXT).flatMap(([family, list]) =>
  list.map((q, i) => ({ id: `${family}-${i + 1}`, text: q.text, kind: "role" as const, family, listenFor: q.listenFor })),
);

export const ALL_QUESTIONS: Question[] = [...BEHAVIOURAL, ...ROLE_QUESTIONS];

export const ASK_THEM: string[] = [
  "What does success look like in this role after the first three months?",
  "What's the biggest challenge the team is working on right now?",
  "How will I get feedback, and how often?",
  "What do people who do well here have in common?",
  "What does a typical week look like for someone in this role?",
  "How has this role changed over the last year?",
  "What training or support is there for someone early in their career?",
  "What are the next steps in the process, and when should I expect to hear back?",
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Which of a competency's signals appear in the text (matched at word starts), and how often in total. */
export function signalHits(text: string, c: Competency): { words: string[]; total: number } {
  const t = text.toLowerCase();
  const words: string[] = [];
  let total = 0;
  for (const sig of c.signals) {
    const n = (t.match(new RegExp(`\\b${esc(sig)}`, "g")) ?? []).length;
    if (n) {
      words.push(sig);
      total += n;
    }
  }
  return { words, total };
}

export function getQuestion(id: string): Question | undefined {
  return ALL_QUESTIONS.find((q) => q.id === id);
}

export function competency(id: CompetencyId): Competency {
  return COMPETENCIES.find((c) => c.id === id)!;
}

/** Stable 32-bit hash, for seeded picks. */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic shuffle: the same seed always gives the same order. */
export function seededShuffle<T>(items: T[], seed: string): T[] {
  let x = hash(seed) || 1;
  const rand = () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
