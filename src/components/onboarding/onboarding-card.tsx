"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { api } from "@/lib/api/client";
import { MiniButton } from "@/components/jobs/kit";

/** Shown on Today until someone finishes or skips the welcome questions. */
export function OnboardingCard({ className }: { className?: string }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <section
      aria-labelledby="welcome-h"
      className={`flex flex-col gap-4 rounded-2xl border border-line bg-brand-soft/50 p-6 sm:flex-row sm:items-center ${className ?? ""}`}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand shadow-[0_1px_2px_rgb(23_21_18/0.06)]">
        <Sparkles className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 id="welcome-h" className="text-[15px] font-semibold">
          Tell Sparr where you are in your search
        </h2>
        <p className="mt-0.5 text-sm text-fg-2">Three quick questions. We use them to open the most useful screen first.</p>
      </div>
      <div className="flex items-center gap-2">
        <MiniButton
          onClick={() => {
            setHidden(true);
            api("/api/me/onboarding/skip", { method: "POST" }).catch(() => {});
          }}
        >
          Not now
        </MiniButton>
        <Link
          href="/dashboard/welcome"
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-fg px-4 text-sm font-medium text-white hover:bg-black"
        >
          Get started <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
