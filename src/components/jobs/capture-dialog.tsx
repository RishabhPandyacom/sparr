"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardPaste, FileText, Sparkle } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api/client";
import type { AppStatus, Application, WorkMode } from "@/lib/api/types";
import { CURRENCIES, PRIORITIES, STATUSES, WORK_MODES } from "@/lib/jobs/model";
import { parsePosting } from "@/lib/jobs/parse-posting";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { inputCls, MiniButton } from "./kit";

type Form = {
  company: string;
  role: string;
  status: AppStatus;
  location: string;
  work_mode: WorkMode | "";
  job_url: string;
  salary_min: string;
  salary_max: string;
  currency: string;
  deadline: string;
  priority: number;
  job_description: string;
};

const blank = (status: AppStatus): Form => ({
  company: "",
  role: "",
  status,
  location: "",
  work_mode: "",
  job_url: "",
  salary_min: "",
  salary_max: "",
  currency: "AUD",
  deadline: "",
  priority: 0,
  job_description: "",
});

/**
 * Add a job: paste the posting and the details are read from it, or fill the
 * form by hand. Everything read is shown for checking before it is saved.
 */
export function CaptureDialog({
  open,
  onOpenChange,
  onCreated,
  defaultStatus = "wishlist",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (app: Application) => void;
  defaultStatus?: AppStatus;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"paste" | "form">("paste");
  const [paste, setPaste] = useState("");
  const [form, setForm] = useState<Form>(() => blank(defaultStatus));
  const [found, setFound] = useState<string[] | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [showJd, setShowJd] = useState(false);

  function reset() {
    setMode("paste");
    setPaste("");
    setForm(blank(defaultStatus));
    setFound(null);
    setErrors({});
    setBanner(null);
    setShowJd(false);
  }

  function read() {
    const p = parsePosting(paste);
    setForm((f) => ({
      ...f,
      company: p.company ?? "",
      role: p.role ?? "",
      location: p.location ?? "",
      work_mode: p.work_mode ?? "",
      job_url: p.job_url ?? "",
      salary_min: p.salary_min?.toString() ?? "",
      salary_max: p.salary_max?.toString() ?? "",
      currency: p.currency ?? f.currency,
      deadline: p.deadline ?? "",
      job_description: p.job_description,
    }));
    setFound(p.found);
    setMode("form");
  }

  const set =
    (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: k === "priority" ? Number(e.target.value) : e.target.value }));

  const num = (s: string) => (s.trim() ? Math.round(Number(s.replace(/[^\d.]/g, ""))) : null);

  async function save(ev: React.FormEvent) {
    ev.preventDefault();
    const e: Record<string, string> = {};
    if (!form.company.trim()) e.company = "Which company is it?";
    if (!form.role.trim()) e.role = "What is the role called?";
    if (form.job_url.trim() && !/^https?:\/\//.test(form.job_url.trim())) e.job_url = "Start the link with http:// or https://";
    const lo = num(form.salary_min);
    const hi = num(form.salary_max);
    if (lo != null && hi != null && lo > hi) e.salary_min = "The minimum is higher than the maximum.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setPending(true);
    setBanner(null);
    try {
      const created = await api<Application>("/api/applications", {
        method: "POST",
        json: {
          company: form.company.trim(),
          role: form.role.trim(),
          status: form.status,
          location: form.location.trim() || null,
          work_mode: form.work_mode || null,
          job_url: form.job_url.trim() || null,
          salary_min: lo,
          salary_max: hi,
          currency: lo != null || hi != null ? form.currency : null,
          deadline: form.deadline || null,
          priority: form.priority,
          job_description: form.job_description.trim() || null,
        },
      });
      onCreated(created);
      onOpenChange(false);
      reset();
      toast.success(`Added ${created.role} at ${created.company}`, {
        action: { label: "Open", onClick: () => router.push(`/dashboard/applications/${created.id}`) },
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields);
        setBanner(err.message);
      } else setBanner("Couldn't save. Please try again.");
    } finally {
      setPending(false);
    }
  }

  const words = form.job_description.trim() ? form.job_description.trim().split(/\s+/).length : 0;
  const foundText = found ?? [];

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o && !pending) reset();
      }}
    >
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[620px]">
        <div className="border-b border-line px-5 pt-5 pb-4">
          <DialogTitle className="text-lg">Add a job</DialogTitle>
          <DialogDescription className="mt-1 text-fg-3">
            Paste the posting and Sparr reads the details out of it, or fill them in yourself.
          </DialogDescription>
          <div role="tablist" aria-label="How to add" className="mt-4 inline-flex rounded-full bg-paper-2 p-0.5">
            {(
              [
                ["paste", "Paste a posting", ClipboardPaste],
                ["form", "Fill in by hand", FileText],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={mode === id}
                onClick={() => setMode(id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors",
                  mode === id ? "bg-white text-fg shadow-[0_1px_2px_rgb(23_21_18/0.08)]" : "text-fg-3 hover:text-fg-2",
                )}
              >
                <Icon className="size-3.5" aria-hidden />
                {label}
              </button>
            ))}
          </div>
        </div>

        {mode === "paste" ? (
          <div className="flex min-h-0 flex-1 flex-col px-5 py-4">
            <label htmlFor="capture-paste" className="sr-only">
              Job posting
            </label>
            <textarea
              id="capture-paste"
              autoFocus
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              maxLength={20000}
              rows={12}
              placeholder={"Copy everything from the job ad (title, company, location, pay, the full description) and paste it here."}
              className="min-h-56 w-full flex-1 resize-none rounded-xl border border-line-2 bg-white p-3 text-sm leading-relaxed outline-none placeholder:text-fg-3 focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xs text-fg-3">Read on your device. Nothing is sent anywhere until you save.</p>
              <MiniButton tone="solid" onClick={read} disabled={paste.trim().length < 20}>
                <Sparkle /> Read posting
              </MiniButton>
            </div>
          </div>
        ) : (
          <form onSubmit={save} noValidate className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              {found && (
                <p className="mb-4 rounded-xl bg-brand-soft px-3.5 py-2.5 text-[13px] text-brand-2">
                  {foundText.length
                    ? `Filled in ${foundText.join(", ")}. Check them, then add anything that's missing.`
                    : "Couldn't pick out the details, so fill them in below. The description is kept."}
                </p>
              )}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Field id="c-company" label="Company" error={errors.company}>
                  <input id="c-company" value={form.company} onChange={set("company")} maxLength={120} aria-invalid={!!errors.company} className={inputCls} />
                </Field>
                <Field id="c-role" label="Role" error={errors.role}>
                  <input id="c-role" value={form.role} onChange={set("role")} maxLength={120} aria-invalid={!!errors.role} className={inputCls} />
                </Field>
                <Field id="c-status" label="Stage">
                  <select id="c-status" value={form.status} onChange={set("status")} className={inputCls}>
                    {STATUSES.map((s) => (
                      <option key={s.status} value={s.status}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="c-priority" label="Priority">
                  <select id="c-priority" value={form.priority} onChange={set("priority")} className={inputCls}>
                    {PRIORITIES.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="c-location" label="Location" optional>
                  <input id="c-location" value={form.location} onChange={set("location")} maxLength={120} className={inputCls} />
                </Field>
                <Field id="c-mode" label="Work mode" optional>
                  <select id="c-mode" value={form.work_mode} onChange={set("work_mode")} className={inputCls}>
                    <option value="">Not set</option>
                    {WORK_MODES.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="c-salary-min" label="Salary" optional error={errors.salary_min ?? errors.salary_max}>
                  <div className="flex gap-1.5">
                    <input id="c-salary-min" inputMode="numeric" placeholder="Min" value={form.salary_min} onChange={set("salary_min")} className={cn(inputCls, "min-w-0")} />
                    <input aria-label="Salary maximum" inputMode="numeric" placeholder="Max" value={form.salary_max} onChange={set("salary_max")} className={cn(inputCls, "min-w-0")} />
                    <select aria-label="Currency" value={form.currency} onChange={set("currency")} className={cn(inputCls, "w-[76px] shrink-0 px-2")}>
                      {CURRENCIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </Field>
                <Field id="c-deadline" label="Applications close" optional>
                  <input id="c-deadline" type="date" value={form.deadline} onChange={set("deadline")} className={inputCls} />
                </Field>
                <div className="sm:col-span-2">
                  <Field id="c-url" label="Link to posting" optional error={errors.job_url}>
                    <input id="c-url" type="url" placeholder="https://" value={form.job_url} onChange={set("job_url")} aria-invalid={!!errors.job_url} className={inputCls} />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  {showJd || !words ? (
                    <Field id="c-jd" label="Job description" optional>
                      <textarea
                        id="c-jd"
                        rows={5}
                        maxLength={20000}
                        value={form.job_description}
                        onChange={set("job_description")}
                        placeholder="Paste it here to see your keyword fit on the job page."
                        className={cn(inputCls, "h-auto py-2 leading-relaxed")}
                      />
                    </Field>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowJd(true)}
                      className="flex w-full items-center gap-2 rounded-xl border border-line bg-paper/60 px-3.5 py-2.5 text-left text-[13px] text-fg-2 hover:bg-paper"
                    >
                      <FileText className="size-4 text-fg-3" aria-hidden />
                      Description attached · {words.toLocaleString()} words
                      <span className="ml-auto font-medium text-brand">Review</span>
                    </button>
                  )}
                </div>
              </div>
              {banner && (
                <p role="alert" className="mt-4 rounded-xl bg-[#fde8ec] px-3.5 py-2.5 text-[13px] text-[#9f1d33]">
                  {banner}
                </p>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-line bg-paper px-5 py-3.5">
              <MiniButton onClick={() => onOpenChange(false)}>Cancel</MiniButton>
              <MiniButton tone="solid" type="submit" disabled={pending} className="h-9 px-4">
                {pending ? "Saving…" : "Save job"}
              </MiniButton>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Field({
  id,
  label,
  optional,
  error,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-fg-2">
        {label}
        {optional && <span className="font-normal text-fg-3"> · optional</span>}
      </label>
      {children}
      {error && (
        <p role="alert" className="text-xs text-[#b4233c]">
          {error}
        </p>
      )}
    </div>
  );
}
