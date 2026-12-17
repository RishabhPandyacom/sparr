"use client";

import { useState } from "react";
import { Check, Copy, Gift } from "lucide-react";
import type { ReferralInfo } from "@/lib/api/types";
import { useHydrated } from "@/lib/jobs/dates";
import { MiniButton } from "@/components/jobs/kit";

export function ReferralCard({ info }: { info: ReferralInfo }) {
  const hydrated = useHydrated();
  const [copied, setCopied] = useState(false);
  const link = `${hydrated ? window.location.origin : ""}/signup?ref=${info.code}`;
  return (
    <section aria-labelledby="ref-h" className="rounded-2xl border border-line bg-white p-6 shadow-[0_1px_2px_rgb(23_21_18/0.04)]">
      <h2 id="ref-h" className="flex items-center gap-2 text-base font-semibold">
        <Gift className="size-4 text-fg-3" aria-hidden /> Invite a friend
      </h2>
      <p className="mt-1 text-sm text-fg-2">
        Know someone job hunting? Share your link. Sparr counts the people who join with it. There is no reward scheme yet,
        so this is just a way to see who you brought along.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input readOnly aria-label="Your invite link" value={link} onFocus={(e) => e.currentTarget.select()} className="h-9 min-w-0 flex-1 rounded-lg border border-line-2 bg-paper px-3 font-mono text-[12.5px]" />
        <MiniButton
          tone="solid"
          className="h-9"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            } catch {}
          }}
        >
          {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
        </MiniButton>
      </div>
      <p className="mt-3 text-[13px] text-fg-3" data-testid="referral-count">
        {info.joined === 0 ? "No one has joined with your link yet." : `${info.joined} ${info.joined === 1 ? "person has" : "people have"} joined with your link.`}
      </p>
    </section>
  );
}
