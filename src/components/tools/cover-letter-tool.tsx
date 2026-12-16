"use client";

import { Fragment, useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { composeCoverLetter, type CoverLetterDraft } from "@/lib/cover-letter/compose";
import { MkButton } from "@/components/mk/mk-button";
import { fieldLabel, panel, textArea, textInput } from "./shared";
import { SAMPLE_JD } from "./samples";

const SAMPLE_HIGHLIGHTS = `Rewrote a manual Excel stock report in SQL, cutting it from a day to under an hour
Built a Power BI dashboard the operations team uses in its weekly review
Trained 4 new staff on the point-of-sale system`;

/** Shows [prompts] highlighted so they can't be missed. */
function Rendered({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\])/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("[") ? (
          <mark key={i} className="rounded bg-butter px-1 text-fg">{p}</mark>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

export function CoverLetterTool() {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [jd, setJd] = useState("");
  const [highlights, setHighlights] = useState("");
  const [skills, setSkills] = useState("");
  const [draft, setDraft] = useState<CoverLetterDraft | null>(null);
  const [copied, setCopied] = useState(false);

  const run = (v = { name, role, company, jd, highlights, skills }) => {
    setDraft(
      composeCoverLetter({
        jobDescription: v.jd,
        name: v.name,
        role: v.role,
        company: v.company,
        highlights: v.highlights.split("\n"),
        skills: v.skills.split(","),
      }),
    );
    requestAnimationFrame(() => document.getElementById("cl-results")?.focus());
  };
  const sample = () => {
    const v = { name: "Jordan Lee", role: "Graduate Data Analyst", company: "Northwind (sample)", jd: SAMPLE_JD, highlights: SAMPLE_HIGHLIGHTS, skills: "SQL, Power BI, Python, Excel" };
    setName(v.name);
    setRole(v.role);
    setCompany(v.company);
    setJd(v.jd);
    setHighlights(v.highlights);
    setSkills(v.skills);
    run(v);
  };

  async function copy() {
    if (!draft) return;
    await navigator.clipboard.writeText(draft.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  function download() {
    if (!draft) return;
    const url = URL.createObjectURL(new Blob([draft.text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "cover-letter.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <form
        className={`${panel} h-fit lg:sticky lg:top-24`}
        onSubmit={(e) => {
          e.preventDefault();
          if (jd.trim().length >= 60) run();
        }}
      >
        <div className="flex justify-end">
          <button type="button" onClick={sample} className="text-[13px] text-brand hover:underline">Try a sample</button>
        </div>
        <div className="mt-1 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cl-role" className={fieldLabel}>Role</label>
            <input id="cl-role" value={role} onChange={(e) => setRole(e.target.value)} className={`${textInput} mt-2`} placeholder="Graduate Data Analyst" />
          </div>
          <div>
            <label htmlFor="cl-company" className={fieldLabel}>Company</label>
            <input id="cl-company" value={company} onChange={(e) => setCompany(e.target.value)} className={`${textInput} mt-2`} placeholder="Northwind" />
          </div>
        </div>
        <label htmlFor="cl-jd" className={`${fieldLabel} mt-4 block`}>Job description</label>
        <textarea id="cl-jd" value={jd} onChange={(e) => setJd(e.target.value)} rows={6} className={`${textArea} mt-2`} placeholder="Paste the job ad" />
        <label htmlFor="cl-highlights" className={`${fieldLabel} mt-4 block`}>What you&apos;ve done, one per line</label>
        <textarea
          id="cl-highlights"
          value={highlights}
          onChange={(e) => setHighlights(e.target.value)}
          rows={4}
          className={`${textArea} mt-2`}
          placeholder={"Built a dashboard the ops team uses every week\nLed a 4-person uni project to a working prototype"}
        />
        <p className="mt-1.5 text-[12.5px] text-fg-3">Start with a verb. Real numbers help; never estimate one you don&apos;t know.</p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cl-skills" className={fieldLabel}>Skills <span className="font-normal text-fg-3">(comma-separated)</span></label>
            <input id="cl-skills" value={skills} onChange={(e) => setSkills(e.target.value)} className={`${textInput} mt-2`} placeholder="SQL, Excel, Python" />
          </div>
          <div>
            <label htmlFor="cl-name" className={fieldLabel}>Your name</label>
            <input id="cl-name" value={name} onChange={(e) => setName(e.target.value)} className={`${textInput} mt-2`} placeholder="Jordan Lee" autoComplete="name" />
          </div>
        </div>
        <MkButton type="submit" size="lg" className="mt-5 w-full" disabled={jd.trim().length < 60}>
          Draft my letter
        </MkButton>
      </form>

      <div id="cl-results" tabIndex={-1} aria-live="polite" className="grid min-w-0 gap-5 outline-none">
        {!draft ? (
          <div className={`${panel} flex min-h-[280px] items-center justify-center text-center`}>
            <p className="max-w-[380px] text-[15px] leading-[1.6] text-fg-2">
              Your draft appears here. Lines only you can write are highlighted as [prompts], so nothing invented slips through.
            </p>
          </div>
        ) : (
          <>
            <section className={panel} aria-labelledby="cl-draft">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="cl-draft" className="text-[16px] font-semibold text-fg">Your draft</h2>
                <span className="text-[13px] text-fg-3">
                  {draft.prompts} {draft.prompts === 1 ? "prompt" : "prompts"} to fill in
                </span>
                <div className="ml-auto flex gap-2">
                  <MkButton type="button" variant="secondary" onClick={copy}>
                    {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copied" : "Copy"}
                  </MkButton>
                  <MkButton type="button" variant="secondary" onClick={download}>
                    <Download className="size-4" /> .txt
                  </MkButton>
                </div>
              </div>
              <div className="mt-5 whitespace-pre-wrap rounded-xl bg-paper p-5 font-serif text-[15px] leading-[1.75] text-fg sm:p-7">
                <Rendered text={draft.text} />
              </div>
            </section>

            {draft.evidence.length > 0 && (
              <section className={panel} aria-labelledby="cl-why">
                <h2 id="cl-why" className="text-[16px] font-semibold text-fg">Why these lines</h2>
                <p className="mt-1 text-[14px] text-fg-2">
                  These were your highlights that best match the posting{draft.matched.length ? `, on ${draft.matched.slice(0, 5).join(", ")}` : ""}.
                </p>
                <ul className="mt-3 grid gap-1.5 text-[14px] text-fg">
                  {draft.evidence.map((e) => <li key={e}>“{e}”</li>)}
                </ul>
              </section>
            )}

            <div className="flex flex-col items-start gap-4 rounded-[20px] bg-fg p-6 text-white sm:flex-row sm:items-center">
              <p className="flex-1 text-[15px] leading-[1.55] text-white/80">
                <strong className="font-semibold text-white">Draft from your saved résumé instead.</strong> In Sparr, pick a résumé and a job, and the letter is linked to that application.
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
