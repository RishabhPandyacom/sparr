/**
 * Rule-based cover-letter composer.
 *
 * Builds a first draft from two things the user already has: their résumé and
 * the posting. The evidence paragraph quotes the user's own bullets that speak
 * most directly to the posting (ranked by the same keyword weights the tailor
 * engine uses); the skills line names only skills the résumé already lists and
 * the posting asks for. Anything it cannot know (why this company, a hiring
 * manager's name) is left as a visible [prompt] for the user to fill in.
 *
 * It never invents an employer, a number, or a skill.
 */
import { ACTION_VERBS } from "@/lib/resume/analysis";
import { extractKeywords, mentions, type ScoredKeyword } from "@/lib/resume/keywords";
import { allSkills, getEntries, type EntryItem, type ResumeContent } from "@/lib/resume/schema";
import { relevance } from "@/lib/resume/tailor";

export type CoverLetterInput = {
  jobDescription: string;
  company?: string;
  role?: string;
  name?: string;
  /** The user's résumé, when they picked one. */
  resume?: ResumeContent | null;
  /** Typed-in achievements, used when there is no résumé (the public tool). */
  highlights?: string[];
  /** Typed-in skills, used when there is no résumé. */
  skills?: string[];
};

export type CoverLetterDraft = {
  text: string;
  /** The résumé lines the letter quotes, so the UI can show its sources. */
  evidence: string[];
  /** Posting keywords the letter names. */
  matched: string[];
  /** How many [prompts] are left for the user to fill in. */
  prompts: number;
};

type Evidence = { text: string; where?: string; score: number };

const BULLET = /^\s*[-•*▪◦‣]\s*/;
/** Irregular past tenses the scorer's verb list doesn't carry. */
const IRREGULAR = new Set(["rewrote", "wrote", "led", "ran", "built", "made", "taught", "grew", "won", "began", "drove", "took", "gave", "set", "cut", "oversaw", "undertook", "sold", "spoke", "brought", "kept", "found", "chose", "held", "met", "saw", "sent", "spent", "thought", "understood", "upheld"]);

/** "Built a dashboard…" → "built a dashboard…", so it reads after "I". Proper nouns stay as written. */
function asClause(bullet: string): { clause: string; verbFirst: boolean } {
  const s = bullet.replace(BULLET, "").trim().replace(/[.;:,]+$/, "");
  const first = s.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "") ?? "";
  const verbFirst = (ACTION_VERBS.has(first) || IRREGULAR.has(first)) && /^[A-Z][a-z]/.test(s);
  return { clause: verbFirst ? s[0].toLowerCase() + s.slice(1) : s, verbFirst };
}

function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Skills show as written on the résumé ("SQL", not "sql"). */
function pickSkills(skills: string[], keywords: ScoredKeyword[], limit = 4): string[] {
  const hits = skills
    .map((s, i) => ({ s, i, score: relevance(s, keywords) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const h of hits) {
    const k = h.s.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      out.push(h.s);
    }
    if (out.length === limit) break;
  }
  return out;
}

function evidenceFrom(entries: EntryItem[], keywords: ScoredKeyword[]): Evidence[] {
  return entries.flatMap((e) =>
    e.bullets
      .filter((b) => b.trim().length > 12 && !b.includes("["))
      .map((b) => ({ text: b.replace(BULLET, "").trim(), where: e.subtitle?.trim() || undefined, score: relevance(b, keywords) })),
  );
}

/** Best two lines, preferring ones that match the posting, then ones with a number in them. */
function bestTwo(items: Evidence[]): Evidence[] {
  const ranked = items
    .map((x, i) => ({ ...x, i, quant: /\d/.test(x.text) ? 1 : 0 }))
    .sort((a, b) => b.score - a.score || b.quant - a.quant || a.i - b.i);
  return ranked.slice(0, 2);
}

function sentence(ev: Evidence, index: number, prevWhere?: string): string {
  const { clause, verbFirst } = asClause(ev.text);
  const also = index > 0 ? "also " : "";
  if (!verbFirst) return index === 0 ? `One example from my experience: ${clause}.` : `Another: ${clause}.`;
  if (ev.where && ev.where !== prevWhere) return `At ${ev.where}, I ${also}${clause}.`;
  return `I ${also}${clause}.`;
}

export function composeCoverLetter(input: CoverLetterInput): CoverLetterDraft {
  const jd = input.jobDescription.trim();
  const keywords = extractKeywords(jd, 24);
  const company = input.company?.trim() || "";
  const role = input.role?.trim() || "";
  const resume = input.resume ?? null;

  // ── Who the writer is now ──────────────────────────────────────────────
  const work = resume ? [...getEntries(resume, "experience")] : [];
  const study = resume ? getEntries(resume, "education") : [];
  const current = work.find((e) => e.current) ?? work[0];
  let now = "";
  if (current?.title && current.subtitle) {
    now = current.current
      ? ` I'm currently ${/^[aeiou]/i.test(current.title) ? "an" : "a"} ${current.title} at ${current.subtitle}.`
      : ` Most recently I worked as ${/^[aeiou]/i.test(current.title) ? "an" : "a"} ${current.title} at ${current.subtitle}.`;
  } else if (study[0]?.title && study[0].subtitle) {
    now = ` I'm ${study[0].current ? "studying" : "a graduate of"} ${study[0].title} at ${study[0].subtitle}.`;
  }

  // ── Evidence and skills, from the user's own material only ────────────
  const projects = resume ? getEntries(resume, "projects") : [];
  const pool: Evidence[] = resume
    ? [...evidenceFrom(work, keywords), ...evidenceFrom(projects, keywords)]
    : (input.highlights ?? [])
        .map((h) => h.trim())
        .filter((h) => h.length > 3)
        .map((text) => ({ text, score: relevance(text, keywords) }));
  const evidence = bestTwo(pool);

  const skillPool = resume ? allSkills(resume) : (input.skills ?? []).map((s) => s.trim()).filter(Boolean);
  const skills = pickSkills(skillPool, keywords);
  const matched = keywords.filter((k) => skills.some((s) => mentions(s, k.term)) || evidence.some((e) => mentions(e.text, k.term))).map((k) => k.term);

  // ── Assemble ────────────────────────────────────────────────────────────
  const roleAt = role && company ? `the ${role} role at ${company}` : role ? `the ${role} role` : company ? `the open role at ${company}` : "this role";
  const opening = `I'm writing to apply for ${roleAt}.${now}`;

  let middle: string;
  if (evidence.length) {
    middle = evidence.map((e, i) => sentence(e, i, i > 0 ? evidence[i - 1].where : undefined)).join(" ");
  } else {
    middle = "[Add one specific result from your experience that matches what this role needs: what you did, and what changed because of it. Numbers help, but only real ones.]";
  }
  if (skills.length >= 2) {
    middle += ` The posting asks for ${list(skills)}, and ${skills.length === 2 ? "both are" : "these are all"} part of how I already work.`;
  } else if (skills.length === 1) {
    middle += ` The posting asks for ${skills[0]}, which I use regularly.`;
  }

  const why = `[Why ${company || "this company"}: name one specific thing (a product, a recent project, or how the team works) and say why it matters to you. Hiring managers read this line most closely.]`;
  const close = `I'd welcome the chance to talk about how I could contribute${company ? ` at ${company}` : ""}. Thank you for your time and consideration.`;

  const name = input.name?.trim() || "[Your name]";
  const text = ["Dear Hiring Manager,", opening, middle, why, close, `Kind regards,\n${name}`].join("\n\n");

  return {
    text,
    evidence: evidence.map((e) => e.text),
    matched,
    prompts: (text.match(/\[[^\]]+\]/g) ?? []).length,
  };
}
