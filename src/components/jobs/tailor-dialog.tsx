"use client";

import { useState, useTransition } from "react";
import { Check, Scissors } from "lucide-react";
import { toast } from "sonner";
import { createTailoredResume } from "@/lib/resume/tailor-actions";
import type { Application } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { DocOption, Fit } from "./job-page";
import { inputCls, MiniButton } from "./kit";

/**
 * Make a tailored copy of a résumé for this job. Reordering is on by default;
 * adding a skill is never on by default. The user ticks only what is true.
 */
export function TailorDialog({
  open,
  onOpenChange,
  app,
  resumes,
  fit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  app: Application;
  resumes: DocOption[];
  fit: Fit | null;
}) {
  const [base, setBase] = useState(fit?.resumeId ?? resumes.find((r) => r.primary)?.id ?? resumes[0]?.id ?? "");
  const [bullets, setBullets] = useState(true);
  const [skills, setSkills] = useState(true);
  const [headline, setHeadline] = useState(true);
  const [add, setAdd] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const candidates = fit?.missing ?? [];

  function submit() {
    start(async () => {
      const res = await createTailoredResume({
        applicationId: app.id,
        baseResumeId: base,
        reorderBullets: bullets,
        reorderSkills: skills,
        setHeadline: headline,
        addSkills: add,
      });
      // Success redirects to the studio; only failures come back here.
      if (res?.error) toast.error(res.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[560px]">
        <div className="border-b border-line px-5 pt-5 pb-4">
          <DialogTitle className="text-lg">Tailor a résumé for this job</DialogTitle>
          <DialogDescription className="mt-1 text-fg-3">
            Makes a new copy for {app.role} at {app.company} and links it to this job. The original stays as it is.
          </DialogDescription>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="tailor-base" className="text-xs font-medium text-fg-2">
              Start from
            </label>
            <select id="tailor-base" value={base} onChange={(e) => setBase(e.target.value)} className={inputCls}>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                  {r.primary ? " (primary)" : ""}
                </option>
              ))}
            </select>
          </div>

          <fieldset>
            <legend className="mb-2 text-xs font-medium text-fg-2">What changes</legend>
            <div className="space-y-1">
              <Toggle checked={bullets} onChange={setBullets} label="Lead each role with its most relevant bullets" hint="Bullets that mention what the posting asks for move up. Nothing is reworded." />
              <Toggle checked={skills} onChange={setSkills} label="Put matching skills first" hint="Your skills list is reordered, not trimmed." />
              <Toggle checked={headline} onChange={setHeadline} label={`Set the headline to “${app.role}”`} hint="The line under your name, which recruiters read first." />
            </div>
          </fieldset>

          {candidates.length > 0 && (
            <fieldset>
              <legend className="mb-1 text-xs font-medium text-fg-2">Add skills you actually have</legend>
              <p className="mb-2.5 text-xs text-fg-3">
                Terms from the posting that{fit ? ` ${fit.resumeTitle}` : " your résumé"} doesn&apos;t mention. Tick only what you
                could talk about for two minutes in an interview. Nothing is ticked for you.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {candidates.map((t) => {
                  const on = add.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => setAdd((list) => (on ? list.filter((x) => x !== t) : [...list, t]))}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors outline-none focus-visible:ring-4 focus-visible:ring-brand/25",
                        on ? "border-fg bg-fg text-white" : "border-line-2 bg-white text-fg-2 hover:bg-paper",
                      )}
                    >
                      {on && <Check className="size-3" aria-hidden />}
                      {t}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          <p className="rounded-xl bg-paper px-3.5 py-2.5 text-xs text-fg-2">
            Your wording, dates, employers and numbers are copied exactly. Nothing is invented.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line bg-paper px-5 py-3.5">
          <MiniButton onClick={() => onOpenChange(false)}>Cancel</MiniButton>
          <MiniButton tone="solid" onClick={submit} disabled={pending || !base} className="h-9 px-4">
            <Scissors /> {pending ? "Tailoring…" : "Create tailored copy"}
          </MiniButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg px-1 py-1.5 hover:bg-paper/70">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[#171512]" />
      <span>
        <span className="block text-sm">{label}</span>
        <span className="block text-xs text-fg-3">{hint}</span>
      </span>
    </label>
  );
}
