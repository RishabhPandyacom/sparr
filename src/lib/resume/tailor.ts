/**
 * Tailor a résumé to one job posting.
 *
 * Deterministic and conservative: it only *reorders* what the user already
 * wrote so the evidence a posting screens for comes first, optionally sets the
 * headline to the target role, and adds only the skills the user explicitly
 * ticked. It never rewrites a bullet, never drops an entry, never changes
 * dates, and never adds a term on its own. Every change is reported so the
 * user can see (and undo) exactly what happened.
 */
import { extractKeywords, matchKeywords, mentions, type ScoredKeyword } from "./keywords";
import { appendSkills } from "./mutations";
import { resumePlainText, type EntryItem, type ResumeContent, type Section } from "./schema";

export type TailorOptions = {
  /** Put the bullets that mention the posting's keywords first, within each entry. */
  reorderBullets: boolean;
  /** Put matching skills first in skills lists. */
  reorderSkills: boolean;
  /** New headline (the line under the name), or null to leave it. */
  headline: string | null;
  /** Terms the user confirmed are true of them. Nothing else is ever added. */
  addSkills: string[];
};

export type TailorChange = {
  kind: "bullets" | "skills" | "headline" | "added";
  text: string;
};

export type TailorResult = {
  content: ResumeContent;
  changes: TailorChange[];
  /** Keyword coverage before and after, 0–100. */
  before: number;
  after: number;
};

export const DEFAULT_TAILOR: TailorOptions = { reorderBullets: true, reorderSkills: true, headline: null, addSkills: [] };

/** How strongly a piece of text speaks to the posting: the summed weight of the keywords it mentions. */
export function relevance(text: string, keywords: ScoredKeyword[]): number {
  let score = 0;
  for (const k of keywords) if (mentions(text, k.term)) score += k.weight;
  return score;
}

/** Stable sort, highest score first. Ties keep the user's own order. */
function byScore<T>(items: T[], score: (t: T) => number): T[] {
  return items
    .map((item, i) => ({ item, i, s: score(item) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.item);
}

const sameOrder = <T,>(a: T[], b: T[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const clip = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function tailorResume(content: ResumeContent, jobDescription: string, opts: TailorOptions): TailorResult {
  const keywords = extractKeywords(jobDescription);
  const before = matchKeywords(jobDescription, content).coverage;
  const changes: TailorChange[] = [];

  const sections: Section[] = content.sections.map((s) => {
    if (s.kind === "entries" && opts.reorderBullets) {
      const entries: EntryItem[] = s.entries.map((e) => {
        if (e.bullets.length < 2) return e;
        const sorted = byScore(e.bullets, (b) => relevance(b, keywords));
        if (sameOrder(sorted, e.bullets)) return e;
        const where = [e.title, e.subtitle].filter(Boolean).join(", ") || s.label;
        changes.push({ kind: "bullets", text: `${where}: led with “${clip(sorted[0])}”` });
        return { ...e, bullets: sorted };
      });
      return { ...s, entries };
    }
    if (s.kind === "tags" && opts.reorderSkills && s.tags.length > 1) {
      const sorted = byScore(s.tags, (t) => relevance(t, keywords));
      if (sameOrder(sorted, s.tags)) return s;
      changes.push({ kind: "skills", text: `${s.label}: moved ${sorted.filter((t) => relevance(t, keywords) > 0).slice(0, 4).join(", ")} to the front` });
      return { ...s, tags: sorted };
    }
    if (s.kind === "groups" && opts.reorderSkills) {
      let moved = false;
      const groups = s.groups.map((g) => {
        const sorted = byScore(g.tags, (t) => relevance(t, keywords));
        if (sameOrder(sorted, g.tags)) return g;
        moved = true;
        return { ...g, tags: sorted };
      });
      if (moved) changes.push({ kind: "skills", text: `${s.label}: matching skills first in each group` });
      return moved ? { ...s, groups } : s;
    }
    return s;
  });

  let next: ResumeContent = { ...content, sections };

  const headline = opts.headline?.trim();
  if (headline && headline !== content.basics.title.trim()) {
    next = { ...next, basics: { ...next.basics, title: headline } };
    changes.push({
      kind: "headline",
      text: content.basics.title.trim() ? `Headline: “${content.basics.title.trim()}” → “${headline}”` : `Headline set to “${headline}”`,
    });
  }

  const text = resumePlainText(next);
  const wanted = [...new Set(opts.addSkills.map((t) => t.trim()).filter(Boolean))].filter((t) => !mentions(text, t));
  if (wanted.length) {
    next = appendSkills(next, wanted);
    changes.push({ kind: "added", text: `Added to skills, as you confirmed: ${wanted.join(", ")}` });
  }

  return { content: next, changes, before, after: matchKeywords(jobDescription, next).coverage };
}
