/**
 * Interview prep pack for one job: the competencies the posting signals, a
 * likely question for each with the user's best matching story, role
 * questions for the role family, questions built on the posting's own tools,
 * the gaps with no story yet, and questions to ask them.
 */
import { ASK_THEM, BEHAVIOURAL, COMPETENCIES, ROLE_QUESTIONS, competency, seededShuffle, signalHits, type CompetencyId, type Question } from "./bank";
import { storiesFor, type Story } from "./stories";
import { extractKeywords } from "@/lib/resume/keywords";
import { matchRoleFamily } from "@/lib/resume/roleLibrary";

export type PrepItem = {
  competency: CompetencyId;
  label: string;
  /** Posting words that point to this competency. */
  why: string[];
  question: Question;
  story: Story | null;
};

export type PrepPack = {
  family: { id: string; label: string };
  items: PrepItem[];
  roleQuestions: Question[];
  toolQuestions: Question[];
  gaps: { id: CompetencyId; label: string }[];
  askThem: string[];
};

const DEFAULTS: CompetencyId[] = ["teamwork", "problem-solving", "failure"];

/** Competencies the posting signals, with the words that signalled them. */
export function competenciesFromPosting(jd: string): { id: CompetencyId; why: string[] }[] {
  const found = COMPETENCIES.filter((c) => c.id !== "motivation")
    .map((c) => {
      const { words, total } = signalHits(jd, c);
      return { id: c.id, why: words, n: total };
    })
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  const ids = found.map((f) => f.id);
  for (const d of DEFAULTS) if (!ids.includes(d)) found.push({ id: d, why: [], n: 0 });
  return found.slice(0, 5).map(({ id, why }) => ({ id, why: why.map((w) => w.replace(/[^a-z -]/g, "")).slice(0, 3) }));
}

export function buildPrepPack(input: { jobId: string; role: string; jobDescription: string; stories: Story[] }): PrepPack {
  const family = matchRoleFamily(input.role || "");
  const seed = input.jobId;

  const motivation = BEHAVIOURAL.filter((q) => q.competency === "motivation");
  const items: PrepItem[] = [
    { competency: "motivation", label: competency("motivation").label, why: [], question: motivation[1], story: null },
    ...competenciesFromPosting(input.jobDescription).map(({ id, why }) => {
      const pool = BEHAVIOURAL.filter((q) => q.competency === id);
      return {
        competency: id,
        label: competency(id).label,
        why,
        question: seededShuffle(pool, `${seed}:${id}`)[0],
        story: storiesFor(input.stories, id)[0] ?? null,
      };
    }),
  ];

  const roleQuestions = ROLE_QUESTIONS.filter((q) => q.family === family.id).slice(0, 3);
  const tools = extractKeywords(input.jobDescription, 20)
    .map((k) => k.term)
    .filter((t) => family.coreSkills.concat(family.tools).some((s) => s.toLowerCase() === t || s.toLowerCase().includes(t)))
    .slice(0, 2);
  const toolQuestions: Question[] = tools.map((t, i) => ({
    id: `tool-${i}`,
    text: `The posting mentions ${t}. Tell me about a time you used it, and what you'd do differently now.`,
    kind: "role",
    family: family.id,
    listenFor: [t, "what you built or analysed", "a result", "what you learned"],
  }));

  const gaps = items.filter((i) => i.competency !== "motivation" && !i.story).map((i) => ({ id: i.competency, label: i.label }));
  return {
    family: { id: family.id, label: family.label },
    items,
    roleQuestions,
    toolQuestions,
    gaps,
    askThem: seededShuffle(ASK_THEM, seed).slice(0, 4),
  };
}
