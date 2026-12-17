/**
 * STAR story bank logic: how complete a story is, which competencies it can
 * answer, which competencies have no story yet, and first drafts from the
 * user's own résumé bullets. Drafts copy the bullet as the action and leave
 * [prompts] for everything else, so nothing is invented.
 */
import { COMPETENCIES, signalHits, type CompetencyId } from "./bank";
import { analyzeAnswer, answerMetrics } from "./answer";
import { getEntries, type ResumeContent } from "@/lib/resume/schema";

export type Story = {
  id: string;
  title: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  competencies: CompetencyId[];
  application_id?: string | null;
  updated_at?: string;
};

export type StoryInput = Omit<Story, "id" | "updated_at">;

export type StoryCheck = { id: string; label: string; ok: boolean; detail: string };
export type StoryReport = { score: number; checks: StoryCheck[]; prompts: number; suggested: CompetencyId[] };

const filled = (s: string) => s.replace(/\[[^\]]*\]/g, "").trim();

/** Competencies a story's text suggests, strongest first. */
export function suggestCompetencies(text: string, limit = 3): CompetencyId[] {
  return COMPETENCIES.filter((c) => c.id !== "motivation")
    .map((c) => ({ id: c.id, n: signalHits(text, c).total }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, limit)
    .map((x) => x.id);
}

export function storyText(s: Pick<Story, "situation" | "task" | "action" | "result">): string {
  return [s.situation, s.task, s.action, s.result].map(filled).filter(Boolean).join(" ");
}

export function scoreStory(s: StoryInput): StoryReport {
  const action = filled(s.action);
  const result = filled(s.result);
  const m = answerMetrics(storyText(s));
  const actionMetrics = answerMetrics(action);
  const checks: StoryCheck[] = [
    { id: "situation", label: "Situation", ok: filled(s.situation).length >= 25, detail: "One or two sentences: where you were and what was going on." },
    { id: "task", label: "Task", ok: filled(s.task).length >= 15, detail: "What you were responsible for, or the goal." },
    { id: "action", label: "Action", ok: action.length >= 60, detail: "What you did, step by step. This should be the longest part." },
    { id: "first-person", label: "Your part is clear", ok: actionMetrics.iCount >= Math.max(1, actionMetrics.weCount), detail: "Write the action as “I…”, not “we…”." },
    { id: "result", label: "Result", ok: result.length >= 20, detail: "What changed because of you, and what you learned." },
    { id: "measurable", label: "Measurable", ok: m.numbers >= 1, detail: "At least one real number: time saved, people helped, before and after." },
    { id: "competency", label: "Tagged", ok: s.competencies.length > 0, detail: "Tag the competencies this story can answer, so it shows up in prep." },
  ];
  const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
  const prompts = [s.situation, s.task, s.action, s.result].join(" ").match(/\[[^\]]+\]/g)?.length ?? 0;
  return { score, checks, prompts, suggested: suggestCompetencies(storyText(s)) };
}

/** Stories that can answer a competency, best first. */
export function storiesFor(stories: Story[], id: CompetencyId): Story[] {
  return stories
    .filter((s) => s.competencies.includes(id))
    .sort((a, b) => scoreStory(b).score - scoreStory(a).score);
}

export type Coverage = { id: CompetencyId; label: string; count: number; best: Story | null }[];

export function coverage(stories: Story[]): Coverage {
  return COMPETENCIES.filter((c) => c.id !== "motivation").map((c) => {
    const list = storiesFor(stories, c.id);
    return { id: c.id, label: c.label, count: list.length, best: list[0] ?? null };
  });
}

/** The answer a story would give if told in order, for rehearsal and scoring. */
export function storyAsAnswer(s: Story): string {
  return storyText(s);
}

export function rehearsalScore(s: Story): number {
  return analyzeAnswer(storyAsAnswer(s)).score;
}

const clip = (s: string, n = 70) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/**
 * First drafts from résumé bullets: one per bullet that already shows a
 * result (has a number), up to `limit`. The bullet becomes the action in the
 * user's words; situation, task and result are prompts to fill in.
 */
export function draftsFromResume(content: ResumeContent, existing: Story[] = [], limit = 6): StoryInput[] {
  const taken = new Set(existing.map((s) => filled(s.action).toLowerCase()));
  const entries = [...getEntries(content, "experience"), ...getEntries(content, "projects"), ...getEntries(content, "leadership")];
  const out: StoryInput[] = [];
  for (const e of entries) {
    for (const b of e.bullets) {
      const bullet = b.replace(/^\s*[-•*]\s*/, "").trim();
      if (bullet.length < 25 || bullet.includes("[") || !/\d/.test(bullet)) continue;
      const action = `I ${bullet[0].toLowerCase()}${bullet.slice(1).replace(/[.;]+$/, "")}.`;
      if (taken.has(action.toLowerCase())) continue;
      const where = [e.title, e.subtitle].filter(Boolean).join(", ");
      out.push({
        title: clip(bullet, 60),
        situation: `[${where ? `As ${where}: w` : "W"}hat was going on, and why did this matter?]`,
        task: "[What were you responsible for, or what was the goal?]",
        action: `${action} [Add the two or three steps you took, in order.]`,
        result: "[What changed because of it? Use the real numbers from your bullet, and what you learned.]",
        competencies: suggestCompetencies(bullet, 2),
      });
      taken.add(action.toLowerCase());
      if (out.length >= limit) return out;
    }
  }
  return out;
}
