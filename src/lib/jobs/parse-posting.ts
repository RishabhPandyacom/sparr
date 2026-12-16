/**
 * Paste-a-job-posting capture.
 *
 * Turns the text of a job ad into a draft job record: company, role, location,
 * work mode, salary range, closing date and link, plus the keywords the posting
 * screens for. Pure and rule-based, like the rest of Sparr's engines.
 *
 * It only fills what the text states. Anything ambiguous (a bare "$" with no
 * country, a 03/04/2027 date, an hourly rate) is left empty for the person to
 * set, never guessed: a wrong salary or deadline is worse than a blank one.
 */
import type { WorkMode } from "@/lib/api/types";
import { extractKeywords } from "@/lib/resume/keywords";

export type ParsedPosting = {
  company: string | null;
  role: string | null;
  location: string | null;
  work_mode: WorkMode | null;
  salary_min: number | null;
  salary_max: number | null;
  currency: string | null;
  deadline: string | null;
  job_url: string | null;
  keywords: string[];
  job_description: string;
  /** Which fields were found, for the "we filled these in" hint. */
  found: string[];
};

const ROLE_WORDS =
  /\b(analyst|engineer|developer|designer|manager|intern(ship)?|graduate|associate|coordinator|specialist|consultant|officer|assistant|scientist|lead|administrator|accountant|advisor|adviser|architect|researcher|technician|representative|executive|strategist|writer|editor|marketer|planner|nurse|teacher|tutor|recruiter|director)\b/i;

const CITIES = [
  "Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide", "Canberra", "Hobart", "Darwin", "Gold Coast", "Newcastle",
  "Auckland", "Wellington", "London", "Manchester", "Birmingham", "Edinburgh", "Glasgow", "Leeds", "Bristol", "Dublin",
  "New York", "San Francisco", "Seattle", "Austin", "Boston", "Chicago", "Los Angeles", "Denver", "Atlanta", "Toronto",
  "Vancouver", "Singapore", "Berlin", "Amsterdam", "Paris", "Bangalore", "Bengaluru", "Mumbai", "Hyderabad", "Pune",
];
const AU_HINT = /\b(AUD|A\$|Australia|NSW|VIC|QLD|WA|SA|ACT|TAS|Sydney|Melbourne|Brisbane|Perth|Adelaide|Canberra|Hobart|\+\s*super(annuation)?)\b/i;
const US_HINT = /\b(USD|US\$|United States|USA|New York|San Francisco|Seattle|Austin|Boston|Chicago|Los Angeles|Denver|Atlanta|401\(?k\)?)\b/i;
const NZ_HINT = /\b(NZD|NZ\$|New Zealand|Auckland|Wellington|Christchurch)\b/i;
const CA_HINT = /\b(CAD|C\$|Canada|Toronto|Vancouver|Montreal)\b/i;
const SG_HINT = /\b(SGD|S\$|Singapore)\b/i;

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTH_RE = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

const clean = (s: string) => s.replace(/\s+/g, " ").replace(/^[\s\-–—:|•*]+|[\s\-–—:|•*.,]+$/g, "").trim();

function labelled(text: string, labels: string): string | null {
  const m = text.match(new RegExp(`^\\s*(?:${labels})\\s*[:–—-]\\s*(.{2,100})$`, "im"));
  return m ? clean(m[1]) : null;
}

function findRole(text: string, lines: string[]): string | null {
  const byLabel = labelled(text, "job\\s*title|position|role|title");
  if (byLabel && byLabel.length <= 80) return byLabel.replace(/\s+(?:at|@)\s+.+$/i, "");
  // "Data Analyst at Canva" / "Graduate Engineer - Atlassian" on an early line.
  for (const line of lines.slice(0, 6)) {
    const m = line.match(/^(.{3,70}?)\s+(?:at|@|[-–—|])\s+(.{2,60})$/);
    if (m && ROLE_WORDS.test(m[1])) return clean(m[1]);
  }
  for (const line of lines.slice(0, 6)) {
    if (line.length <= 70 && ROLE_WORDS.test(line) && !/[.!?]$/.test(line) && line.split(" ").length <= 9) {
      return clean(line);
    }
  }
  const hiring = text.match(/(?:hiring|seeking|looking for)\s+(?:an?\s+)?((?:[A-Z][\w/&+-]*\s+){0,3}[A-Z][\w/&+-]*)/);
  return hiring && ROLE_WORDS.test(hiring[1]) ? clean(hiring[1]) : null;
}

function findCompany(text: string, lines: string[]): string | null {
  const byLabel = labelled(text, "company|employer|organisation|organization|hiring company");
  if (byLabel && byLabel.length <= 60) return byLabel;
  for (const line of lines.slice(0, 6)) {
    const m = line.match(/^(.{3,70}?)\s+(?:at|@|[-–—|])\s+(.{2,60})$/);
    if (m && ROLE_WORDS.test(m[1]) && !ROLE_WORDS.test(m[2])) return clean(m[2]);
  }
  // Job-board layout: role on the first line, company on the second.
  if (lines.length > 1 && ROLE_WORDS.test(lines[0]) && lines[0].length <= 70) {
    const second = lines[1];
    const looksLikeName = /^[A-Z0-9][\w&'., -]{1,50}$/.test(second) && second.split(" ").length <= 5;
    const isOther = /[:$£€]|\d{2,}/.test(second) || ROLE_WORDS.test(second) || CITIES.some((c) => second.includes(c));
    if (looksLikeName && !isOther) return clean(second);
  }
  const patterns = [
    /^\s*[Aa]bout\s+((?:[A-Z][\w&'.-]*)(?:\s+[A-Z][\w&'.-]*){0,3})\s*$/m,
    /\b(?:join|at)\s+((?:[A-Z][\w&'.-]*)(?:\s+[A-Z][\w&'.-]*){0,3}),?\s+(?:we|you|our|a|the)\b/,
    /\b((?:[A-Z][\w&'.-]*)(?:\s+[A-Z][\w&'.-]*){0,3})\s+is\s+(?:hiring|looking|seeking)\b/,
  ];
  const skip = /^(the|our|this|we|you|us|role|team|company|job|about)$/i;
  for (const re of patterns) {
    const m = text.match(re);
    if (m && !skip.test(m[1]) && !ROLE_WORDS.test(m[1])) return clean(m[1]);
  }
  return null;
}

function findLocation(text: string): string | null {
  const byLabel = labelled(text, "location|based in|office|city");
  if (byLabel && byLabel.length <= 80) return byLabel;
  for (const city of CITIES) {
    const m = text.match(new RegExp(`\\b${city}\\b(?:,?\\s*(?:NSW|VIC|QLD|WA|SA|ACT|TAS|NT|[A-Z]{2}|UK|Australia|USA))?`));
    if (m) return clean(m[0]);
  }
  return null;
}

function findWorkMode(text: string): WorkMode | null {
  const t = text.toLowerCase();
  if (/\bhybrid\b/.test(t)) return "hybrid";
  if (/\b(not|no)\s+(a\s+)?remote\b/.test(t)) return /\b(on-?site|in[- ]office)\b/.test(t) ? "onsite" : null;
  if (/\b(fully remote|remote[- ]first|100% remote|work from home|wfh|remote)\b/.test(t)) return "remote";
  if (/\b(on-?site|in[- ]office|office-based)\b/.test(t)) return "onsite";
  return null;
}

/** Parses "85,000", "85k", "85.5k" into whole units. */
function amount(raw: string, k?: string): number {
  const n = parseFloat(raw.replace(/,/g, ""));
  return Math.round(k ? n * 1000 : n);
}

function findSalary(text: string): Pick<ParsedPosting, "salary_min" | "salary_max" | "currency"> {
  const none = { salary_min: null, salary_max: null, currency: null };
  const sym = "(A\\$|AU\\$|US\\$|NZ\\$|C\\$|S\\$|\\$|£|€|₹|AUD\\s?|USD\\s?|GBP\\s?|EUR\\s?|NZD\\s?|CAD\\s?|SGD\\s?|INR\\s?)";
  const num = "(\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?)\\s*(k|K)?";
  const range = new RegExp(`${sym}\\s?${num}\\s*(?:-|–|—|to)\\s*${sym}?\\s?${num}`);
  const single = new RegExp(`${sym}\\s?${num}`);
  const m = text.match(range);
  let low: number, high: number, symbol: string, tail: string;
  if (m) {
    symbol = m[1].trim();
    low = amount(m[2], m[3]);
    high = amount(m[5], m[6] ?? m[3]);
    tail = text.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 30);
  } else {
    const s = text.match(single);
    if (!s) return none;
    symbol = s[1].trim();
    low = high = amount(s[2], s[3]);
    tail = text.slice((s.index ?? 0) + s[0].length, (s.index ?? 0) + s[0].length + 30);
  }
  // Hourly or daily rates are not an annual salary: leave them for the person.
  if (/^\s*(?:\/|per|an?)\s*(hr|hour|day|week|wk)/i.test(tail) || low < 1000) return none;
  if (low > high) [low, high] = [high, low];

  const bySymbol: Record<string, string> = {
    "A$": "AUD", "AU$": "AUD", AUD: "AUD", "US$": "USD", USD: "USD", "NZ$": "NZD", NZD: "NZD", "C$": "CAD", CAD: "CAD",
    "S$": "SGD", SGD: "SGD", "£": "GBP", GBP: "GBP", "€": "EUR", EUR: "EUR", "₹": "INR", INR: "INR",
  };
  let currency: string | null = bySymbol[symbol] ?? null;
  if (!currency && symbol === "$") {
    const hints = [AU_HINT.test(text) && "AUD", US_HINT.test(text) && "USD", NZ_HINT.test(text) && "NZD", CA_HINT.test(text) && "CAD", SG_HINT.test(text) && "SGD"].filter(Boolean);
    currency = hints.length === 1 ? (hints[0] as string) : null; // ambiguous: leave it
  }
  return { salary_min: low, salary_max: high, currency };
}

const iso = (y: number, m: number, d: number) =>
  `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

function validDate(y: number, m: number, d: number) {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function findDeadline(text: string): string | null {
  const ctx = /(?:applications?\s+close|closing\s+date|close[sd]?\s+on|apply\s+(?:by|before)|deadline)[^\n]{0,40}/i.exec(text);
  if (!ctx) return null;
  const s = ctx[0];
  let m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m && validDate(+m[1], +m[2], +m[3])) return iso(+m[1], +m[2], +m[3]);
  m = s.match(new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH_RE}\\.?,?\\s+(\\d{4})`, "i"));
  if (m) {
    const mon = MONTHS.findIndex((x) => x.startsWith(m![2].toLowerCase().slice(0, 3))) + 1;
    if (validDate(+m[3], mon, +m[1])) return iso(+m[3], mon, +m[1]);
  }
  m = s.match(new RegExp(`${MONTH_RE}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})`, "i"));
  if (m) {
    const mon = MONTHS.findIndex((x) => x.startsWith(m![1].toLowerCase().slice(0, 3))) + 1;
    if (validDate(+m[3], mon, +m[2])) return iso(+m[3], mon, +m[2]);
  }
  // Numeric dates only when unambiguous (one part above 12).
  m = s.match(/(\d{1,2})[/.](\d{1,2})[/.](\d{4})/);
  if (m) {
    const a = +m[1], b = +m[2], y = +m[3];
    if (a > 12 && validDate(y, b, a)) return iso(y, b, a);
    if (b > 12 && validDate(y, a, b)) return iso(y, a, b);
  }
  return null;
}

export function parsePosting(input: string): ParsedPosting {
  const text = input.replace(/\r/g, "").replace(/ /g, " ").trim();
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const url = text.match(/https?:\/\/[^\s)<>"']+/)?.[0]?.replace(/[.,]+$/, "") ?? null;

  const parsed: ParsedPosting = {
    company: findCompany(text, lines),
    role: findRole(text, lines),
    location: findLocation(text),
    work_mode: findWorkMode(text),
    ...findSalary(text),
    deadline: findDeadline(text),
    job_url: url,
    keywords: text.length > 40 ? extractKeywords(text, 12).map((k) => k.term) : [],
    job_description: text.slice(0, 20000),
    found: [],
  };
  const labels: [keyof ParsedPosting, string][] = [
    ["company", "company"], ["role", "role"], ["location", "location"], ["work_mode", "work mode"],
    ["salary_min", "salary"], ["deadline", "closing date"], ["job_url", "link"],
  ];
  parsed.found = labels.filter(([k]) => parsed[k] != null).map(([, l]) => l);
  return parsed;
}
