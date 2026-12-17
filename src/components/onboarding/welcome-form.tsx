"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import type { SearchStage } from "@/lib/api/types";
import { inputCls, MiniButton } from "@/components/jobs/kit";
import { cn } from "@/lib/utils";

export const STAGES: { id: SearchStage; title: string; hint: string; next: { label: string; href: string } }[] = [
  { id: "exploring", title: "Exploring", hint: "Working out what roles fit me.", next: { label: "Check where you stand", href: "/dashboard/career-plan" } },
  { id: "applying", title: "Applying", hint: "Sending applications, keeping track.", next: { label: "Log your first job", href: "/dashboard/applications?new=1" } },
  { id: "interviewing", title: "Interviewing", hint: "I have interviews coming up.", next: { label: "Practise an answer", href: "/dashboard/practice" } },
  { id: "deciding", title: "Deciding", hint: "I have an offer to weigh.", next: { label: "Compare your offers", href: "/dashboard/offers" } },
];

export function WelcomeForm({ initialName, initialRole }: { initialName: string; initialRole: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [role, setRole] = useState(initialRole);
  const [stage, setStage] = useState<SearchStage | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function finish(skip: boolean) {
    setBusy(true);
    setError(null);
    try {
      if (skip) await api("/api/me/onboarding/skip", { method: "POST" });
      else
        await api("/api/me/onboarding", {
          method: "PUT",
          json: { full_name: name || null, target_role: role || null, search_stage: stage },
        });
      const next = STAGES.find((s) => s.id === stage)?.next.href;
      router.push(!skip && next ? next : "/dashboard");
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void finish(false);
      }}
      className="grid gap-7"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium">
          What should we call you?
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          The role you are aiming for
          <input className={inputCls} value={role} onChange={(e) => setRole(e.target.value)} placeholder="Data Analyst" maxLength={80} />
        </label>
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Where are you in your search?</legend>
        <p className="mt-1 text-[13px] text-fg-3">We open the most useful screen for it. You can change your mind any time.</p>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {STAGES.map((s) => (
            <label
              key={s.id}
              className={cn(
                "flex cursor-pointer flex-col gap-0.5 rounded-xl border bg-white px-4 py-3 transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand/20",
                stage === s.id ? "border-brand bg-brand-soft/40" : "border-line-2 hover:bg-paper",
              )}
            >
              <input type="radio" name="stage" value={s.id} checked={stage === s.id} onChange={() => setStage(s.id)} className="sr-only" />
              <span className="text-sm font-semibold">{s.title}</span>
              <span className="text-[13px] text-fg-2">{s.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-[#b4233c]">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MiniButton disabled={busy} onClick={() => void finish(true)}>
          Skip for now
        </MiniButton>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-fg px-5 text-sm font-medium text-white outline-none transition-colors hover:bg-black focus-visible:ring-4 focus-visible:ring-brand/25 disabled:opacity-60"
        >
          {busy ? "Saving…" : "Continue"} <ArrowRight className="size-4" aria-hidden />
        </button>
      </div>
    </form>
  );
}
