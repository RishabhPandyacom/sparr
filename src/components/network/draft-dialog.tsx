"use client";

import { useState } from "react";
import { Copy, Mail, Send } from "lucide-react";
import { toast } from "sonner";
import { draftMessage, openPrompts, TEMPLATES, type TemplateKind } from "@/lib/network/contacts";
import type { Contact } from "@/lib/api/types";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { MiniButton, inputCls } from "@/components/jobs/kit";
import { cn } from "@/lib/utils";

export type DraftJob = { id: string; company: string; role: string };

/**
 * Outreach drafts: pick a situation, edit the text, copy it or open it in the
 * mail app, then log it as sent. Unknown details stay as visible [prompts].
 */
export function DraftDialog({
  open,
  onOpenChange,
  contact,
  myName,
  jobs,
  initialKind = "intro",
  initialJobId = null,
  onLogged,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  contact: Contact;
  myName: string | null;
  jobs: DraftJob[];
  initialKind?: TemplateKind;
  initialJobId?: string | null;
  onLogged: (input: { kind: "email" | "message"; summary: string; application_id: string | null }) => Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[760px]">
        <Composer
          contact={contact}
          myName={myName}
          jobs={jobs}
          initialKind={initialKind}
          initialJobId={initialJobId}
          onLogged={onLogged}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function Composer({
  contact,
  myName,
  jobs,
  initialKind,
  initialJobId,
  onLogged,
  onClose,
}: {
  contact: Contact;
  myName: string | null;
  jobs: DraftJob[];
  initialKind: TemplateKind;
  initialJobId: string | null;
  onLogged: (input: { kind: "email" | "message"; summary: string; application_id: string | null }) => Promise<void>;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<TemplateKind>(initialKind);
  const [jobId, setJobId] = useState<string | null>(initialJobId);
  const build = (k: TemplateKind, j: string | null) => {
    const job = jobs.find((x) => x.id === j);
    return draftMessage(k, {
      contactName: contact.name,
      company: contact.company,
      myName,
      role: job?.role ?? null,
      jobCompany: job?.company ?? null,
    });
  };
  const [draft, setDraft] = useState(() => build(initialKind, initialJobId));
  const [busy, setBusy] = useState(false);
  const prompts = openPrompts(`${draft.subject}\n${draft.body}`);

  function pick(k: TemplateKind, j: string | null) {
    setKind(k);
    setJobId(j);
    setDraft(build(k, j));
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${draft.subject}\n\n${draft.body}`);
      toast.success("Copied");
    } catch {
      toast.error("Couldn't copy. Select the text and copy it instead.");
    }
  }

  async function logSent() {
    setBusy(true);
    try {
      await onLogged({
        kind: contact.email ? "email" : "message",
        summary: `${TEMPLATES.find((t) => t.value === kind)?.label}: ${draft.subject}`.slice(0, 2000),
        application_id: jobId,
      });
      onClose();
    } finally {
      setBusy(false);
    }
  }

  const mailto = contact.email
    ? `mailto:${encodeURIComponent(contact.email)}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`
    : null;

  return (
    <>
      <div className="border-b border-line px-5 pb-4 pt-5">
        <DialogTitle className="text-lg">Write to {contact.name}</DialogTitle>
        <DialogDescription className="mt-1 text-fg-3">
          A starting point, not a finished message. Replace every [prompt] with something true and specific before you send it.
        </DialogDescription>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[220px_minmax(0,1fr)]">
        <div className="border-b border-line p-3 md:border-b-0 md:border-r" role="radiogroup" aria-label="Kind of message">
          {TEMPLATES.map((t) => (
            <button
              key={t.value}
              type="button"
              role="radio"
              aria-checked={kind === t.value}
              onClick={() => pick(t.value, jobId)}
              className={cn(
                "mb-1 block w-full rounded-lg px-3 py-2 text-left outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20",
                kind === t.value ? "bg-fg text-white" : "hover:bg-paper-2",
              )}
            >
              <span className="block text-[13.5px] font-medium">{t.label}</span>
              <span className={cn("block text-[12px]", kind === t.value ? "text-white/70" : "text-fg-3")}>{t.when}</span>
            </button>
          ))}
        </div>
        <div className="min-w-0 space-y-3 p-5">
          {jobs.length > 0 && (
            <div>
              <label htmlFor="draft-job" className="text-[12.5px] font-medium text-fg-2">About a job</label>
              <select
                id="draft-job"
                value={jobId ?? ""}
                onChange={(e) => pick(kind, e.target.value || null)}
                className={cn(inputCls, "mt-1")}
              >
                <option value="">No specific job</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>{j.role} · {j.company}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="draft-subject" className="text-[12.5px] font-medium text-fg-2">Subject</label>
            <input
              id="draft-subject"
              value={draft.subject}
              onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
              className={cn(inputCls, "mt-1")}
            />
          </div>
          <div>
            <label htmlFor="draft-body" className="text-[12.5px] font-medium text-fg-2">Message</label>
            <textarea
              id="draft-body"
              value={draft.body}
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
              rows={12}
              className="mt-1 w-full resize-y rounded-lg border border-line-2 bg-white px-3 py-2 text-[14px] leading-[1.6] outline-none focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15"
            />
          </div>
          <p className={cn("text-[12.5px]", prompts.length ? "text-[#9a6700]" : "text-[#1f7a4d]")} aria-live="polite">
            {prompts.length ? `${prompts.length} ${prompts.length === 1 ? "prompt" : "prompts"} left to fill in.` : "No prompts left. Read it once more, then send."}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
        <MiniButton tone="outline" onClick={copy}>
          <Copy /> Copy
        </MiniButton>
        {mailto && (
          <a
            href={mailto}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line-2 bg-white px-3 text-[13px] font-medium text-fg hover:bg-paper [&_svg]:size-3.5"
          >
            <Mail /> Open in email
          </a>
        )}
        <MiniButton tone="solid" className="ml-auto" onClick={logSent} disabled={busy}>
          <Send /> Log as sent
        </MiniButton>
      </div>
    </>
  );
}
