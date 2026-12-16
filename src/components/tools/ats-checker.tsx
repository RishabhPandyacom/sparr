"use client";

import { useState } from "react";
import { checkAts, type AtsReport } from "@/lib/ats/check";
import { MkButton } from "@/components/mk/mk-button";
import { Chips, Score, StatusIcon, fieldLabel, panel, textArea, revealResults } from "./shared";
import { SAMPLE_JD, SAMPLE_RESUME } from "./samples";

const MIN = 80;

export function AtsChecker() {
  const [text, setText] = useState("");
  const [jd, setJd] = useState("");
  const [withJd, setWithJd] = useState(false);
  const [report, setReport] = useState<AtsReport | null>(null);

  const run = (t = text, j = withJd ? jd : "") => {
    setReport(checkAts(t, j));
    requestAnimationFrame(() => revealResults("ats-results"));
  };
  const sample = () => {
    setText(SAMPLE_RESUME);
    setJd(SAMPLE_JD);
    setWithJd(true);
    run(SAMPLE_RESUME, SAMPLE_JD);
  };
  const words = text.split(/\s+/).filter(Boolean).length;
  const top = report ? [...report.analysis.findings].sort((a, b) => b.cost - a.cost).slice(0, 6) : [];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <form
        className={`${panel} h-fit lg:sticky lg:top-24`}
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim().length >= MIN) run();
        }}
      >
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="ats-text" className={fieldLabel}>Your résumé text</label>
          <button type="button" onClick={sample} className="text-[13px] text-brand hover:underline">Try a sample</button>
        </div>
        <textarea
          id="ats-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={14}
          className={`${textArea} mt-2 font-mono text-[13px]`}
          placeholder={"Open your résumé, select all, copy, and paste here.\n\nJordan Lee\njordan@example.com | 0400 000 000\n\nExperience\n…"}
        />
        <p className="mt-1.5 text-[12.5px] text-fg-3">{words ? `${words} words` : "Plain text works best."}</p>

        <label className="mt-4 flex items-center gap-2 text-[14px] text-fg">
          <input type="checkbox" checked={withJd} onChange={(e) => setWithJd(e.target.checked)} className="size-4 accent-[#171512]" />
          Also match against a job description
        </label>
        {withJd && (
          <>
            <label htmlFor="ats-jd" className="sr-only">Job description</label>
            <textarea
              id="ats-jd"
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              rows={6}
              className={`${textArea} mt-2`}
              placeholder="Paste the job ad"
            />
          </>
        )}

        <MkButton type="submit" size="lg" className="mt-5 w-full" disabled={text.trim().length < MIN}>
          Check my résumé
        </MkButton>
      </form>

      <div id="ats-results" tabIndex={-1} aria-live="polite" className="grid min-w-0 scroll-mt-24 gap-5 outline-none">
        {!report ? (
          <div className={`${panel} flex min-h-[280px] flex-col items-center justify-center text-center`}>
            <p className="max-w-[360px] text-[15px] leading-[1.6] text-fg-2">
              Your results appear here: what a screening system can read, what to fix, and how well you match the job.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Score label="Readability" value={report.readability} note="How cleanly a parser can pull out your details and structure." />
              <Score label="Content" value={report.content} note={`${report.analysis.grade}. Scored on impact, clarity and completeness.`} />
            </div>

            <section className={panel} aria-labelledby="ats-checks">
              <h2 id="ats-checks" className="text-[16px] font-semibold text-fg">Can a screening system read it?</h2>
              <ul className="mt-4 divide-y divide-line">
                {report.checks.map((c) => (
                  <li key={c.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                    <StatusIcon status={c.status} />
                    <div className="min-w-0">
                      <div className="text-[14.5px] font-medium text-fg">{c.label}</div>
                      <p className="mt-0.5 text-[14px] leading-[1.55] text-fg-2">{c.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className={panel} aria-labelledby="ats-read">
              <h2 id="ats-read" className="text-[16px] font-semibold text-fg">What it read</h2>
              <dl className="mt-4 grid grid-cols-[110px_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-[14px]">
                <dt className="text-fg-3">Name</dt>
                <dd className="truncate text-fg">{report.extracted.name || "Not found"}</dd>
                <dt className="text-fg-3">Email</dt>
                <dd className="truncate text-fg">{report.extracted.email || "Not found"}</dd>
                <dt className="text-fg-3">Phone</dt>
                <dd className="truncate text-fg">{report.extracted.phone || "Not found"}</dd>
                <dt className="text-fg-3">Roles</dt>
                <dd className="text-fg">{report.extracted.entries} found, {report.extracted.datedEntries} with dates</dd>
                <dt className="text-fg-3">Sections</dt>
                <dd>
                  <Chips tone="plain" items={report.extracted.sections.map((s) => `${s.label} · ${s.detail}`)} />
                </dd>
              </dl>
            </section>

            {top.length > 0 && (
              <section className={panel} aria-labelledby="ats-fixes">
                <h2 id="ats-fixes" className="text-[16px] font-semibold text-fg">Biggest content fixes</h2>
                <ul className="mt-4 grid gap-3">
                  {top.map((f) => (
                    <li key={f.id} className="flex gap-3">
                      <span className="mt-0.5 w-9 shrink-0 text-right text-[13px] font-semibold tabular-nums text-[#b4233c]">−{f.cost}</span>
                      <div className="min-w-0">
                        <div className="text-[14.5px] font-medium text-fg">{f.title}</div>
                        <p className="mt-0.5 text-[14px] leading-[1.55] text-fg-2">{f.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {report.keywords && (
              <section className={panel} aria-labelledby="ats-keywords">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 id="ats-keywords" className="text-[16px] font-semibold text-fg">Job keywords</h2>
                  <span className="text-[14px] text-fg-2"><strong className="text-fg">{report.keywords.coverage}%</strong> covered</span>
                </div>
                <h3 className="mt-4 text-[13px] font-medium text-fg-3">You mention</h3>
                <div className="mt-2"><Chips tone="match" items={report.keywords.matched.slice(0, 18).map((k) => k.term)} /></div>
                <h3 className="mt-4 text-[13px] font-medium text-fg-3">Missing (add only what&apos;s true)</h3>
                <div className="mt-2"><Chips tone="miss" items={report.keywords.missing.slice(0, 18).map((k) => k.term)} /></div>
              </section>
            )}

            <div className="flex flex-col items-start gap-4 rounded-[20px] bg-fg p-6 text-white sm:flex-row sm:items-center">
              <p className="flex-1 text-[15px] leading-[1.55] text-white/80">
                <strong className="font-semibold text-white">Fix it with the score updating as you type.</strong> Paste this text into Sparr&apos;s résumé studio, choose an ATS-safe template and export a clean PDF.
              </p>
              <MkButton href="/signup" variant="inverse" arrow>
                Open the studio free
              </MkButton>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
