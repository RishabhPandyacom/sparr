/**
 * Multiple-choice bank for the MCQ round. Every question has one correct
 * option and a one-line explanation shown on the results page. Questions are
 * grouped into sets; a free-text topic picks the sets it names, and the
 * chosen difficulty is preferred, never required.
 */
import { seededShuffle } from "./bank";

export type Level = "easy" | "medium" | "hard";
export type McqItem = {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  /** Index of the correct option. */
  answer: 0 | 1 | 2 | 3;
  explain: string;
  level: Level;
};
export type McqSet = { id: string; label: string; keywords: string[]; items: McqItem[] };

const q = (id: string, level: Level, prompt: string, options: McqItem["options"], answer: McqItem["answer"], explain: string): McqItem => ({
  id, level, prompt, options, answer, explain,
});

export const MCQ_SETS: McqSet[] = [
  {
    id: "web",
    label: "Software and the web",
    keywords: ["software", "javascript", "js", "typescript", "react", "web", "frontend", "front end", "backend", "back end", "api", "engineer", "developer", "coding", "programming", "computer science", "cs", "full stack", "node"],
    items: [
      q("web-1", "easy", "Which HTTP method is meant for reading data without changing it?", ["GET", "POST", "PATCH", "DELETE"], 0, "GET retrieves a resource and should have no side effects."),
      q("web-2", "easy", "What does an HTTP 404 status code mean?", ["The server crashed", "The resource wasn't found", "You aren't logged in", "The request was too large"], 1, "404 Not Found: the server has nothing at that URL. 401 means not authenticated; 5xx means a server error."),
      q("web-3", "medium", "An API call is idempotent when…", ["It always returns JSON", "Repeating it has the same effect as making it once", "It is encrypted end to end", "It needs no authentication"], 1, "PUT and DELETE are designed to be idempotent; POST usually is not."),
      q("web-4", "medium", "In JavaScript, what does `[1, 2, 3].map((x) => x * 2)` return?", ["6", "[2, 4, 6]", "undefined", "[1, 2, 3]"], 1, "map returns a new array with the function applied to every element, leaving the original unchanged."),
      q("web-5", "medium", "What is the main reason to add an index to a database column?", ["To save disk space", "To speed up lookups that filter or sort on it", "To encrypt the column", "To stop duplicate rows"], 1, "Indexes trade extra storage and slower writes for faster reads. Uniqueness needs a unique constraint, not just an index."),
      q("web-6", "hard", "In React, why should a list item have a stable `key`?", ["It is required for CSS", "So React can match items between renders and keep their state", "It makes the list render faster on the server only", "It prevents XSS"], 1, "Keys let React tell which item is which when the list changes; an index as key breaks when items are reordered."),
      q("web-7", "hard", "Which of these best prevents SQL injection?", ["Escaping quotes by hand", "Parameterised queries", "Hiding error messages", "Using POST instead of GET"], 1, "Parameterised (prepared) queries send values separately from the SQL, so input can't change the query's structure."),
      q("web-8", "easy", "What does `git commit` do?", ["Uploads changes to GitHub", "Records staged changes in the local history", "Deletes a branch", "Merges two branches"], 1, "A commit is local. `git push` is what sends commits to a remote."),
      q("web-9", "medium", "What is the time complexity of binary search on a sorted array of n items?", ["O(1)", "O(log n)", "O(n)", "O(n log n)"], 1, "Each step halves the search space, so it takes about log₂ n steps."),
      q("web-10", "hard", "Which data structure gives average O(1) lookup by key?", ["Linked list", "Sorted array", "Hash map", "Binary heap"], 2, "A hash map computes where a key lives; a sorted array needs O(log n) binary search."),
    ],
  },
  {
    id: "data",
    label: "Data and analytics",
    keywords: ["data", "analyst", "analytics", "sql", "excel", "statistics", "stats", "bi", "tableau", "power bi", "python", "pandas", "dashboard", "science", "scientist", "insight"],
    items: [
      q("data-1", "easy", "Which SQL clause filters rows before they are grouped?", ["HAVING", "WHERE", "ORDER BY", "LIMIT"], 1, "WHERE filters rows; HAVING filters groups after GROUP BY."),
      q("data-2", "easy", "The median of 3, 7, 8, 10, 40 is…", ["7", "8", "13.6", "10"], 1, "The median is the middle value of the sorted list. The mean (13.6) is pulled up by the outlier 40."),
      q("data-3", "medium", "A LEFT JOIN from customers to orders returns…", ["Only customers with orders", "All customers, with order columns empty where there's no match", "All orders, even without a customer", "Only orders with a customer"], 1, "LEFT JOIN keeps every row from the left table and fills unmatched right-side columns with NULL."),
      q("data-4", "medium", "Ice-cream sales and sunburn both rise in summer. This is an example of…", ["Causation", "A confounding variable", "Sampling bias", "Overfitting"], 1, "Hot weather drives both. Correlation alone doesn't show one causes the other."),
      q("data-5", "medium", "Which chart is usually best for showing a trend over time?", ["Pie chart", "Line chart", "Scatter plot", "Treemap"], 1, "Line charts show change across an ordered axis such as time."),
      q("data-6", "hard", "An A/B test reports p = 0.03 at a 0.05 threshold. What does that mean?", ["There's a 97% chance B is better", "If there were no real difference, a result this extreme would happen about 3% of the time", "B is 3% better than A", "The test needs 3% more users"], 1, "A p-value is about the data assuming no effect, not the probability that the hypothesis is true."),
      q("data-7", "hard", "In SQL, `COUNT(column)` differs from `COUNT(*)` because it…", ["Counts distinct values only", "Skips rows where that column is NULL", "Is faster", "Counts columns, not rows"], 1, "COUNT(*) counts rows; COUNT(col) counts non-NULL values in col."),
      q("data-8", "easy", "In Excel or Sheets, which function looks up a value in a table by a key?", ["SUMIF", "XLOOKUP (or VLOOKUP)", "CONCAT", "ROUND"], 1, "XLOOKUP, and the older VLOOKUP, find a key and return a matching value."),
      q("data-9", "medium", "Your dashboard's conversion rate doubled overnight. What should you check first?", ["Present it to leadership", "Whether tracking or the metric's definition changed", "Redesign the dashboard", "Ignore it"], 1, "Sudden jumps are often instrumentation changes. Rule those out before calling it a real change."),
    ],
  },
  {
    id: "product",
    label: "Product and design",
    keywords: ["product", "pm", "product manager", "ux", "ui", "design", "designer", "user research", "roadmap", "agile", "scrum"],
    items: [
      q("prod-1", "easy", "An MVP (minimum viable product) is mainly for…", ["Launching the final product quickly", "Learning whether an idea works with the least effort", "Impressing investors with features", "Replacing user research"], 1, "An MVP tests a key assumption with real users before investing more."),
      q("prod-2", "medium", "Which is the best example of a north-star metric for a music streaming app?", ["Number of app downloads", "Time spent listening each week", "Number of employees", "Page load time"], 1, "A north-star metric tracks the value users get. Downloads don't show whether people actually listen."),
      q("prod-3", "medium", "In RICE prioritisation, the four factors are…", ["Revenue, Impact, Cost, Effort", "Reach, Impact, Confidence, Effort", "Risk, Insight, Change, Ease", "Reach, Investment, Cost, Effort"], 1, "RICE score = Reach × Impact × Confidence ÷ Effort."),
      q("prod-4", "easy", "In a usability test, the moderator should mostly…", ["Explain how the feature works", "Watch and ask open questions while the user tries tasks", "Defend the design", "Fix bugs live"], 1, "Explaining the design hides the problems you are trying to find."),
      q("prod-5", "hard", "Five of five users fail the same task in testing. The most useful next step is…", ["Test with 50 more users first", "Find why they failed and change the design", "Ship and watch analytics", "Add a help article"], 1, "A consistent failure in a small sample is a strong signal; more testing of the same design adds little."),
      q("prod-6", "medium", "A user story usually follows which format?", ["As a [user], I want [goal], so that [benefit]", "Given, When, Then", "Problem, Solution, Price", "Who, What, Where"], 0, "Given/When/Then is the format for acceptance criteria, not for the story itself."),
      q("prod-7", "hard", "Which accessibility issue affects the most people?", ["Missing ARIA roles on divs", "Low colour contrast in text", "No dark mode", "No animation"], 1, "Low-contrast text is the most common failure in accessibility audits and affects people with low vision, and anyone in bright light."),
    ],
  },
  {
    id: "business",
    label: "Business and finance",
    keywords: ["business", "finance", "financial", "accounting", "consulting", "consultant", "commercial", "strategy", "banking", "investment", "economics", "operations", "analyst"],
    items: [
      q("biz-1", "easy", "Gross margin is…", ["Revenue minus all expenses", "Revenue minus cost of goods sold, as a share of revenue", "Profit after tax", "Cash in the bank"], 1, "Gross margin leaves out operating costs; net margin includes everything."),
      q("biz-2", "easy", "Revenue is $200k and costs are $150k. The profit margin is…", ["25%", "33%", "75%", "50%"], 0, "Profit is $50k, and $50k ÷ $200k = 25%."),
      q("biz-3", "medium", "Which statement shows a company's assets, liabilities and equity at a point in time?", ["Income statement", "Balance sheet", "Cash flow statement", "Budget"], 1, "The balance sheet is a snapshot; the income statement covers a period."),
      q("biz-4", "medium", "A profitable company can still run out of money because…", ["Profit and cash timing differ (e.g. customers pay late)", "Profit is always fake", "Taxes are paid daily", "Banks freeze profitable accounts"], 0, "Revenue can be recorded before the cash arrives, which is why companies watch working capital."),
      q("biz-5", "hard", "A market-sizing estimate should start with…", ["A precise number from memory", "A clear structure of assumptions you can state and check", "The biggest number you can justify", "Competitors' revenue only"], 1, "Interviewers grade the structure and reasoning, not the final number."),
      q("biz-6", "medium", "Fixed costs are $10k a month and each unit earns $20 above its variable cost. Break-even is…", ["200 units", "500 units", "1,000 units", "2,000 units"], 1, "Break-even = fixed costs ÷ contribution per unit = 10,000 ÷ 20 = 500."),
      q("biz-7", "hard", "If a 10% price rise loses 5% of unit sales and costs don't change, revenue…", ["Falls about 5%", "Rises about 4.5%", "Rises 10%", "Stays the same"], 1, "1.10 × 0.95 = 1.045, so revenue rises by about 4.5%."),
    ],
  },
  {
    id: "marketing",
    label: "Marketing and growth",
    keywords: ["marketing", "growth", "seo", "social", "content", "brand", "campaign", "digital", "advertising", "communications", "sales"],
    items: [
      q("mkt-1", "easy", "CTR (click-through rate) is…", ["Clicks ÷ impressions", "Sales ÷ clicks", "Cost ÷ clicks", "Impressions ÷ users"], 0, "Sales ÷ clicks is the conversion rate; cost ÷ clicks is CPC."),
      q("mkt-2", "medium", "Customer acquisition cost (CAC) is $50 and lifetime value is $40. This means…", ["The channel is healthy", "Each new customer loses money over their lifetime", "Prices should drop", "You need more impressions"], 1, "A sustainable model needs LTV comfortably above CAC; around 3:1 is a common guide."),
      q("mkt-3", "medium", "Which is the strongest SEO practice?", ["Repeating the keyword in white text", "Content that answers the searcher's question, with a clear title", "Buying thousands of backlinks", "Hiding text from visitors"], 1, "Search engines penalise hidden text and bought links; useful, well-structured pages rank."),
      q("mkt-4", "easy", "A/B testing an email subject line means…", ["Sending two versions to similar groups and comparing results", "Sending the email twice", "Testing on your team first", "Using two languages"], 0, "Random, comparable groups are what make the comparison fair."),
      q("mkt-5", "hard", "Last-click attribution tends to…", ["Over-credit early awareness channels", "Over-credit the final touch, such as branded search", "Credit every channel equally", "Ignore paid channels"], 1, "Channels that introduced the customer get no credit under last-click."),
      q("mkt-6", "medium", "A target persona is most useful when it's based on…", ["The team's assumptions", "Research with real customers", "Competitors' ads", "Demographics only"], 1, "Personas made from assumptions repeat the team's blind spots."),
    ],
  },
  {
    id: "workplace",
    label: "Interview and workplace skills",
    keywords: ["behavioural", "behavioral", "general", "graduate", "internship", "workplace", "interview", "soft skills", "communication", "teamwork", "leadership", "hr", "people", "customer service", "retail", "hospitality"],
    items: [
      q("work-1", "easy", "In the STAR method, the “R” stands for…", ["Reason", "Result", "Reflection", "Recommendation"], 1, "Situation, Task, Action, Result. End with what changed, ideally measured."),
      q("work-2", "easy", "When asked “Tell me about yourself”, the strongest answer is…", ["Your life story from school", "A short present–past–future pitch linked to the role", "Your hobbies", "A recital of your résumé"], 1, "Present role or studies, the relevant past, and why this job next: about a minute."),
      q("work-3", "medium", "You realise you'll miss a deadline. The best first move is…", ["Work overnight and say nothing", "Tell the person relying on it early, with a new date and options", "Wait to see if anyone notices", "Hand it to a colleague"], 1, "Early warning with options lets others plan. Surprises damage trust more than delays do."),
      q("work-4", "medium", "In a behavioural answer, “we” instead of “I” is a problem because…", ["It's grammatically wrong", "The interviewer can't tell what you personally did", "It sounds too modest", "It isn't a problem"], 1, "Credit the team, but make your own actions explicit."),
      q("work-5", "hard", "Asked about a weakness, the strongest answer…", ["Claims you have none", "Names a real one and shows what you're doing about it", "Uses a disguised strength like perfectionism", "Changes the subject"], 1, "Interviewers listen for self-awareness and progress; a disguised strength sounds rehearsed."),
      q("work-6", "easy", "At the end of an interview, asking a question of your own…", ["Looks unprepared", "Shows interest and helps you judge the role", "Is only for senior roles", "Should be about salary first"], 1, "Ask about the work, the team or how success is measured."),
      q("work-7", "medium", "Two teammates disagree about an approach in a meeting. The most useful thing you can do is…", ["Side with the more senior person", "Restate both views and suggest how to decide (criteria, a small test)", "Stay out of it", "Pick the faster option"], 1, "Separating the decision criteria from the people helps the group move on."),
      q("work-8", "hard", "Your manager asks for something that conflicts with another urgent request. You should…", ["Do both badly", "Make the trade-off visible and ask which comes first", "Do whichever is easier", "Refuse one without saying why"], 1, "Making priorities explicit is a core prioritisation skill interviewers ask about."),
    ],
  },
];

const ALL_ITEMS = MCQ_SETS.flatMap((s) => s.items);

/** The sets a free-text topic names; everything when it names none. */
export function setsForTopic(topic: string | null | undefined): McqSet[] {
  const t = ` ${(topic ?? "").toLowerCase().replace(/[^a-z0-9+# ]/g, " ").replace(/\s+/g, " ")} `;
  if (!t.trim()) return MCQ_SETS;
  const hits = MCQ_SETS.map((s) => ({ s, n: s.keywords.filter((k) => t.includes(` ${k} `)).length })).filter((x) => x.n > 0);
  if (!hits.length) return MCQ_SETS;
  const top = Math.max(...hits.map((h) => h.n));
  return hits.filter((h) => h.n === top || h.n >= 2).map((h) => h.s);
}

const RANK: Record<Level, number> = { easy: 0, medium: 1, hard: 2 };

/**
 * Picks `count` questions for a session: from the topic's sets, preferring
 * the chosen difficulty, topping up from other sets if a set runs short.
 * Option order is shuffled per session so the answer isn't always in one spot.
 */
export function pickMcq(input: { topic?: string | null; difficulty?: string | null; seed: string; count?: number }) {
  const count = input.count ?? 5;
  const level: Level = input.difficulty === "easy" || input.difficulty === "hard" ? input.difficulty : "medium";
  const primary = setsForTopic(input.topic).flatMap((s) => s.items);
  const byFit = (list: McqItem[]) =>
    seededShuffle(list, input.seed).sort((a, b) => Math.abs(RANK[a.level] - RANK[level]) - Math.abs(RANK[b.level] - RANK[level]));
  const chosen = byFit(primary).slice(0, count);
  if (chosen.length < count) chosen.push(...byFit(ALL_ITEMS.filter((i) => !chosen.includes(i))).slice(0, count - chosen.length));

  const keys = ["a", "b", "c", "d"];
  return chosen.map((item) => {
    const order = seededShuffle([0, 1, 2, 3], `${input.seed}:${item.id}`);
    return {
      id: item.id,
      prompt: item.prompt,
      options: order.map((i, k) => ({ key: keys[k], text: item.options[i] })),
      correct_option_key: keys[order.indexOf(item.answer)],
      explain: item.explain,
    };
  });
}

/** The explanation for a stored prompt, for the results page. */
export function explainFor(prompt: string): string | null {
  return ALL_ITEMS.find((i) => i.prompt === prompt)?.explain ?? null;
}
