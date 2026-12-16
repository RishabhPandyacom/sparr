/**
 * ATS readability check for pasted résumé text.
 *
 * Applicant tracking systems first *parse* a résumé into fields (name,
 * contact, jobs, dates, skills), then rank it. This check runs the same two
 * steps locally: the importer stands in for the parser and reports what it
 * could and could not extract, and the existing résumé scorer rates the
 * content. Every result traces to a named rule; nothing is sent anywhere.
 *
 * It cannot see the file itself (fonts, images, text boxes), so it says so
 * rather than guessing.
 */
import { analyzeResume, type ResumeAnalysis } from "@/lib/resume/analysis";
import type { KeywordMatch } from "@/lib/resume/keywords";
import { parseResumeText } from "@/lib/resume/parse";
import type { ResumeContent } from "@/lib/resume/schema";

export type CheckStatus = "pass" | "warn" | "fail";
export type AtsCheck = { id: string; label: string; status: CheckStatus; detail: string };

export type AtsReport = {
  /** 0–100: how cleanly a parser could read it. */
  readability: number;
  /** 0–100: the content score from the résumé scorer. */
  content: number;
  checks: AtsCheck[];
  extracted: {
    name: string;
    email: string;
    phone: string;
    sections: { label: string; detail: string }[];
    entries: number;
    datedEntries: number;
    words: number;
  };
  analysis: ResumeAnalysis;
  keywords: KeywordMatch | null;
  /** The parsed document, so a signed-in user can open it in the studio. */
  document: ResumeContent;
};

const WEIGHT: Record<CheckStatus, number> = { pass: 1, warn: 0.5, fail: 0 };
const ICON_FONT = /[\uE000-\uF8FF]/g; // private-use glyphs: icon fonts that paste as boxes
const DECORATIVE = /[\u2500-\u27BF\u{1F300}-\u{1FAFF}]/gu; // box drawing, shapes, symbols, dingbats, emoji (bullets excluded below)
const OK_BULLETS = /[•▪◦‣■●○]/g;

export function checkAts(text: string, jobDescription?: string): AtsReport {
  const raw = text.replace(/\r\n?/g, "\n");
  const doc = parseResumeText(raw);
  const analysis = analyzeResume(doc, jobDescription?.trim() || undefined);
  const lines = raw.split("\n").filter((l) => l.trim());
  const words = raw.split(/\s+/).filter(Boolean).length;

  const entrySections = doc.sections.filter((s) => s.kind === "entries");
  const entries = entrySections.flatMap((s) => (s.kind === "entries" ? s.entries : []));
  const dated = entries.filter((e) => e.startDate || e.endDate || e.current).length;
  const has = (key: string) => doc.sections.some((s) => s.key === key);

  const checks: AtsCheck[] = [];
  const add = (id: string, label: string, status: CheckStatus, detail: string) => checks.push({ id, label, status, detail });

  // Contact details
  add("email", "Email address", doc.basics.email ? "pass" : "fail",
    doc.basics.email ? `Found ${doc.basics.email}.` : "No email address found. Recruiters can't reply, and some systems reject the application.");
  add("phone", "Phone number", doc.basics.phone ? "pass" : "warn",
    doc.basics.phone ? `Found ${doc.basics.phone}.` : "No phone number found. Many recruiters call before they email.");
  add("name", "Name at the top", doc.basics.fullName ? "pass" : "warn",
    doc.basics.fullName ? `Read as “${doc.basics.fullName}”.` : "The first line didn't read as a name. Put your name alone on the first line.");
  const emailLine = lines.findIndex((l) => l.includes("@"));
  if (doc.basics.email) {
    add("contact-top", "Contact details near the top", emailLine > -1 && emailLine < 8 ? "pass" : "warn",
      emailLine > -1 && emailLine < 8 ? "Contact details sit in the first few lines, where parsers look." : "Your email appears far down. If it lives in a page header or footer, some systems skip it.");
  }

  // Structure
  add("experience", "Experience section", has("experience") ? "pass" : "fail",
    has("experience") ? "A recognisable experience heading was found." : "No heading read as Experience. Use a plain heading such as “Experience” or “Work experience”.");
  add("education", "Education section", has("education") ? "pass" : "warn",
    has("education") ? "A recognisable education heading was found." : "No heading read as Education. Most graduate screens filter on it.");
  add("skills", "Skills section", has("skills") ? "pass" : "warn",
    has("skills") ? "A skills list was found, which is where keyword matching starts." : "No skills list found. A plain “Skills” section is the easiest place for a parser to find keywords.");
  if (entries.length) {
    const ratio = dated / entries.length;
    add("dates", "Dates on roles", ratio >= 0.8 ? "pass" : ratio >= 0.5 ? "warn" : "fail",
      `${dated} of ${entries.length} entries have dates a parser could read. Use “Mar 2024 – Present” or “2023 – 2024”.`);
  }

  // Layout clues from the raw text
  const columnar = lines.filter((l) => /\S(\t|\s{4,})\S/.test(l.trim())).length;
  const columnShare = lines.length ? columnar / lines.length : 0;
  add("columns", "Single-column text", columnShare > 0.15 ? "warn" : "pass",
    columnShare > 0.15
      ? `${columnar} lines have wide gaps or tabs mid-line, which usually means columns or a table. Many systems read those out of order.`
      : "Text reads top to bottom with no sign of columns or tables.");
  const glyphs = (raw.match(ICON_FONT)?.length ?? 0) + (raw.replace(OK_BULLETS, "").match(DECORATIVE)?.length ?? 0);
  add("characters", "Plain characters", glyphs > 3 ? "warn" : "pass",
    glyphs > 3 ? `${glyphs} icons, emoji or decorative symbols found. They often come through as boxes or question marks.` : "No icon-font or decorative characters that tend to break.");
  add("length", "Length", words < 200 ? "warn" : words > 1100 ? "warn" : "pass",
    words < 200 ? `${words} words. That's thin for a parser to work with; most strong one-page résumés run 350–700.`
      : words > 1100 ? `${words} words, likely over two pages. Early-career résumés read best at one page.`
      : `${words} words, about ${analysis.stats.estimatedPages} page${analysis.stats.estimatedPages === 1 ? "" : "s"}.`);

  const readability = Math.round((checks.reduce((n, c) => n + WEIGHT[c.status], 0) / checks.length) * 100);

  const sections = doc.sections.map((s) => ({
    label: s.label,
    detail: s.kind === "entries" ? `${s.entries.length} ${s.entries.length === 1 ? "entry" : "entries"}` : s.kind === "tags" ? `${s.tags.length} items` : s.kind === "groups" ? `${s.groups.length} groups` : "text",
  }));

  return {
    readability,
    content: analysis.score,
    checks,
    extracted: { name: doc.basics.fullName, email: doc.basics.email, phone: doc.basics.phone, sections, entries: entries.length, datedEntries: dated, words },
    analysis,
    keywords: analysis.keywords,
    document: doc,
  };
}
