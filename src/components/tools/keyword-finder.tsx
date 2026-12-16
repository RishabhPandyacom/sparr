"use client";

import { useState } from "react";
import { parsePosting, type ParsedPosting } from "@/lib/jobs/parse-posting";
import { formatSalary, WORK_MODES } from "@/lib/jobs/model";
import { formatDay } from "@/lib/jobs/dates";
import { extractKeywords, matchKeywords, type KeywordMatch, type ScoredKeyword } from "@/lib/resume/keywords";
import { parseResumeText } from "@/lib/resume/parse";
import { MkButton } from "@/components/mk/mk-button";
import { cn } from "@/lib/utils";
import { Chips, fieldLabel, panel, textArea, revealResults } from "./shared";
import { SAMPLE_JD, SAMPLE_RESUME } from "./samples";

/** The employer's name and place aren't skills: drop them before ranking (as the job page does). */
function withoutNames(text: string, names: (string | null)[]): string {
  let out = text;
  for (const n of names) {
    for (const part of (n ?? "").split(/[,·]/)) {
      const p = part.trim();
      if (p.length > 2) out = out.replace(new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), " ");
    }
  }
  return out;
}

type Result = { keywords: ScoredKeyword[]; posting: ParsedPosting; match: KeywordMatch | null };

export function KeywordFinder() {
  const [jd, setJd] = useState("");
  const [resume, setResume] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  const run = (j = jd, r = resume) => {
    const posting = parsePosting(j);
    const text = withoutNames(j, [posting.company, posting.location]);
    const keywords = extractKeywords(text, 30);
    const match = r.trim().length > 40 ? matchKeywords(text, parseResumeText(r)) : null;
    setResult({ keywords, posting, match });
    requestAnimationFrame(() => revealResults("kw-results"));
  };
  const sample = () => {
    setJd(SAMPLE_JD);
    setResume(SAMPLE_RESUME);
    run(SAMPLE_JD, SAMPLE_RESUME);
  };

  const matched = new Set(result?.match?.matched.map((k) => k.term) ?? []);
  const p = result?.posting;
  const facts: [string, string | null][] = p
    ? [
        ["Role", p.role],
        ["Company", p.company],
        ["Location", p.location],
        ["Work mode", WORK_MODES.find((w) => w.value === p.work_mode)?.label ?? null],
        ["Salary", formatSalary(p)],
        ["Closes", p.deadline ? formatDay(p.deadline, { day: "numeric", month: "short", year: "numeric" }) : null],
      ]
    : [];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <form
        className={`${panel} h-fit lg:sticky lg:top-24`}
        onSubmit={(e) => {
          e.preventDefault();
          if (jd.trim().length >= 60) run();
        }}
      >
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="kw-jd" className={fieldLabel}>Job description</label>
          <button type="button" onClick={sample} className="text-[13px] text-brand hover:underline">Try a sample</button>
        </div>
        <textarea id="kw-jd" value={jd} onChange={(e) => setJd(e.target.value)} rows={11} className={`${textArea} mt-2`} placeholder="Paste the full job ad, including requirements." />
        <label htmlFor="kw-resume" className={`${fieldLabel} mt-4 block`}>
          Your résumé <span className="font-normal text-fg-3">(optional)</span>
        </label>
        <textarea id="kw-resume" value={resume} onChange={(e) => setResume(e.target.value)} rows={6} className={`${textArea} mt-2`} placeholder="Paste your résumé text to see matched and missing terms." />
        <MkButton type="submit" size="lg" className="mt-5 w-full" disabled={jd.trim().length < 60}>
          Find keywords
        </MkButton>
      </form>

      <div id="kw-results" tabIndex={-1} aria-live="polite" className="grid min-w-0 scroll-mt-24 gap-5 outline-none">
        {!result ? (
          <div className={`${panel} flex min-h-[280px] items-center justify-center text-center`}>
            <p className="max-w-[360px] text-[15px] leading-[1.6] text-fg-2">
              The terms this job screens for appear here, strongest first, with what the posting says about pay, place and deadline.
            </p>
          </div>
        ) : (
          <>
            {result.match && (
              <div className={`${panel} flex flex-wrap items-baseline gap-x-6 gap-y-2`}>
                <div>
                  <span className="text-[34px] font-semibold tracking-[-0.04em] text-fg">{result.match.coverage}%</span>
                  <span className="ml-2 text-[14px] text-fg-2">of the posting&apos;s weighted keywords appear in your résumé</span>
                </div>
              </div>
            )}

            <section className={panel} aria-labelledby="kw-list">
              <h2 id="kw-list" className="text-[16px] font-semibold text-fg">Keywords, by weight</h2>
              {result.keywords.length === 0 ? (
                <p className="mt-3 text-[14px] text-fg-2">No clear keywords found. Paste the full posting, including its requirements.</p>
              ) : (
                <ul className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2.5 sm:grid-cols-2">
                  {result.keywords.map((k) => {
                    const have = matched.has(k.term);
                    return (
                      <li key={k.term} className="flex items-center gap-3">
                        <span className={cn("min-w-0 flex-1 truncate text-[14.5px]", have ? "font-medium text-fg" : "text-fg")}>
                          {k.term}
                          {result.match && <span className="sr-only">{have ? " (in your résumé)" : " (missing)"}</span>}
                        </span>
                        <span aria-hidden className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-paper-2">
                          <span className={cn("block h-full rounded-full", have ? "bg-[#1f7a4d]" : "bg-fg")} style={{ width: `${k.weight * 10}%` }} />
                        </span>
                        <span className="w-6 shrink-0 text-right text-[12px] tabular-nums text-fg-3" aria-label={`weight ${k.weight} of 10`}>{k.weight}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {result.match && <p className="mt-4 text-[13px] text-fg-3">Green bars are terms your résumé already mentions.</p>}
            </section>

            {result.match && (
              <section className={panel} aria-labelledby="kw-missing">
                <h2 id="kw-missing" className="text-[16px] font-semibold text-fg">Missing from your résumé</h2>
                <p className="mt-1 text-[14px] text-fg-2">Add a term only if it&apos;s true, ideally in a bullet that shows you using it.</p>
                <div className="mt-3"><Chips tone="miss" items={result.match.missing.slice(0, 20).map((k) => k.term)} /></div>
              </section>
            )}

            <section className={panel} aria-labelledby="kw-facts">
              <h2 id="kw-facts" className="text-[16px] font-semibold text-fg">What the posting states</h2>
              <dl className="mt-4 grid grid-cols-[100px_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-[14px]">
                {facts.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-fg-3">{k}</dt>
                    <dd className={v ? "text-fg" : "text-fg-3"}>{v ?? "Not stated"}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-[13px] text-fg-3">Anything unclear, such as a salary with no currency, is left as not stated rather than guessed.</p>
            </section>

            <div className="flex flex-col items-start gap-4 rounded-[20px] bg-fg p-6 text-white sm:flex-row sm:items-center">
              <p className="flex-1 text-[15px] leading-[1.55] text-white/80">
                <strong className="font-semibold text-white">Save the job and tailor a copy in one click.</strong> Sparr puts your most relevant bullets first for each posting, and never adds a skill you didn&apos;t confirm.
              </p>
              <MkButton href="/signup" variant="inverse" arrow>
                Try Sparr free
              </MkButton>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
