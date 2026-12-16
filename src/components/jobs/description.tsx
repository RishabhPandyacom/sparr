"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, FileSearch, Minus, PenLine, Scissors } from "lucide-react";
import type { Application } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import type { DocOption, Fit } from "./job-page";
import { TailorDialog } from "./tailor-dialog";
import { Hint, MiniButton, Panel } from "./kit";

const MAX = 20000;

/** The job description, editable, plus how well a résumé covers its keywords. */
export function DescriptionPanel({
  app,
  fit,
  resumes,
  onPatch,
}: {
  app: Application;
  fit: Fit | null;
  resumes: DocOption[];
  onPatch: (v: Partial<Application>) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(app.job_description ?? "");
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const jd = app.job_description?.trim() ?? "";

  async function save() {
    setSaving(true);
    const ok = await onPatch({ job_description: draft.trim() || null });
    setSaving(false);
    if (ok) setEditing(false);
  }

  return (
    <Panel
      title="Job description"
      icon={FileSearch}
      id="description"
      action={
        !editing && (
          <MiniButton
            onClick={() => {
              setDraft(app.job_description ?? "");
              setEditing(true);
            }}
          >
            <PenLine /> {jd ? "Edit" : "Paste"}
          </MiniButton>
        )
      }
    >
      {editing ? (
        <div>
          <label htmlFor="jd-text" className="sr-only">
            Job description
          </label>
          <textarea
            id="jd-text"
            autoFocus
            value={draft}
            maxLength={MAX}
            onChange={(e) => setDraft(e.target.value)}
            rows={12}
            placeholder="Paste the full posting: responsibilities, requirements, nice-to-haves."
            className="w-full resize-y rounded-xl border border-line-2 bg-white p-3 text-sm leading-relaxed outline-none focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15"
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-xs text-fg-3 tabular-nums">
              {draft.length.toLocaleString()} / {MAX.toLocaleString()}
            </span>
            <div className="flex gap-2">
              <MiniButton onClick={() => setEditing(false)}>Cancel</MiniButton>
              <MiniButton tone="solid" onClick={save} disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </MiniButton>
            </div>
          </div>
        </div>
      ) : jd ? (
        <div>
          <div
            className={cn(
              "relative overflow-hidden text-sm leading-relaxed whitespace-pre-line text-fg-2",
              !expanded && "max-h-56",
            )}
          >
            {jd}
            {!expanded && jd.length > 600 && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white" />
            )}
          </div>
          {jd.length > 600 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-2 text-[13px] font-medium text-brand hover:underline"
            >
              {expanded ? "Show less" : "Show full description"}
            </button>
          )}
        </div>
      ) : (
        <Hint>
          Paste the posting to see which of its keywords your résumé already covers, and which are missing.
        </Hint>
      )}

      {!editing && jd && <FitCard fit={fit} app={app} resumes={resumes} />}
    </Panel>
  );
}

function FitCard({ fit, app, resumes }: { fit: Fit | null; app: Application; resumes: DocOption[] }) {
  const [tailoring, setTailoring] = useState(false);
  if (!fit) {
    return (
      <div className="mt-5 border-t border-line pt-4 text-sm text-fg-3">
        {`Keyword fit appears once there's a longer description and at least one résumé. `}
        <Link href="/dashboard/resumes/new" className="font-medium text-brand hover:underline">
          Create a résumé
        </Link>
      </div>
    );
  }
  const pct = Math.max(0, Math.min(100, Math.round(fit.coverage)));
  const tone = pct >= 70 ? "#1a7f4b" : pct >= 45 ? "#9a6700" : "#b4233c";
  return (
    <div className="mt-5 border-t border-line pt-4" aria-labelledby="fit-h">
      <div className="flex flex-wrap items-center gap-4">
        <div
          className="grid size-14 shrink-0 place-items-center rounded-full"
          style={{ background: `conic-gradient(${tone} ${pct * 3.6}deg, var(--color-paper-2) 0deg)` }}
          aria-hidden
        >
          <span className="grid size-11 place-items-center rounded-full bg-white text-sm font-semibold tabular-nums">{pct}%</span>
        </div>
        <div className="min-w-0 flex-1">
          <h3 id="fit-h" className="text-sm font-semibold">
            Keyword coverage: {pct}%
          </h3>
          <p className="text-[13px] text-fg-3">
            Measured against{" "}
            <Link href={`/dashboard/resumes/${fit.resumeId}/edit?job=${app.id}`} className="font-medium text-fg-2 hover:underline">
              {fit.resumeTitle}
            </Link>
            {fit.linked ? ", the résumé linked to this job." : ". Link a résumé under Documents to measure that one instead."}
          </p>
        </div>
        <MiniButton tone="outline" onClick={() => setTailoring(true)}>
          <Scissors /> Tailor a copy
        </MiniButton>
      </div>
      <TailorDialog key={String(tailoring)} open={tailoring} onOpenChange={setTailoring} app={app} resumes={resumes} fit={fit} />
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <KeywordList title="Already covered" icon={Check} words={fit.matched} tone="bg-mint text-[#14532d]" empty="None yet." />
        <KeywordList
          title="Missing from your résumé"
          icon={Minus}
          words={fit.missing}
          tone="bg-paper-2 text-fg-2"
          empty="Nothing obvious is missing."
        />
      </div>
      {fit.missing.length > 0 && (
        <p className="mt-3 text-xs text-fg-3">
          Add a missing term only where it is true of your experience. Keyword stuffing is easy to spot.
        </p>
      )}
    </div>
  );
}

function KeywordList({
  title,
  icon: Icon,
  words,
  tone,
  empty,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  words: string[];
  tone: string;
  empty: string;
}) {
  return (
    <div className="min-w-0">
      <h4 className="mb-2 text-xs font-medium text-fg-3">{title}</h4>
      {words.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {words.map((w) => (
            <li key={w} className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs", tone)}>
              <Icon className="size-3" aria-hidden />
              {w}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-fg-3">{empty}</p>
      )}
    </div>
  );
}
