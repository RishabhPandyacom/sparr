"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HandCoins } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api/client";
import type { Offer } from "@/lib/api/types";
import { fmt, money, OFFER_STATUSES } from "@/lib/offers/compare";
import { relativeDays, todayYmd, useHydrated } from "@/lib/jobs/dates";
import { MiniButton, Panel } from "@/components/jobs/kit";

/** The offer on a job page: its headline numbers, and the way into the comparison. */
export function OfferCard({ jobId, offer }: { jobId: string; offer: Offer | null }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const today = hydrated ? todayYmd() : null;
  const [busy, setBusy] = useState(false);

  async function record() {
    setBusy(true);
    try {
      const row = await api<Offer>("/api/offers", { method: "POST", json: { application_id: jobId } });
      router.push(`/dashboard/offers?edit=${row.id}`);
    } catch (e) {
      toast.error("Couldn't add the offer", { description: e instanceof ApiError ? e.message : undefined });
      setBusy(false);
    }
  }

  if (!offer) {
    return (
      <Panel title="Offer" icon={HandCoins} id="offer">
        <p className="text-[13px] text-fg-3">Record the numbers once, then weigh this offer against any others on what matters to you.</p>
        <MiniButton tone="solid" className="mt-3" onClick={record} disabled={busy}>
          Add offer details
        </MiniButton>
      </Panel>
    );
  }

  const m = money(offer);
  return (
    <Panel
      title="Offer"
      icon={HandCoins}
      id="offer"
      action={<span className="text-xs text-fg-3">{OFFER_STATUSES.find((s) => s.value === offer.status)?.label}</span>}
    >
      {m.incomplete ? (
        <p className="text-[13px] text-fg-3">No salary recorded yet.</p>
      ) : (
        <dl className="grid grid-cols-2 gap-3">
          <div>
            <dt className="text-[12px] text-fg-3">Per year</dt>
            <dd className="text-[17px] font-semibold tabular-nums">{fmt(m.annual, offer.currency)}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-fg-3">First year</dt>
            <dd className="text-[17px] font-semibold tabular-nums">{fmt(m.firstYear, offer.currency)}</dd>
          </div>
        </dl>
      )}
      {offer.decide_by && today && offer.status !== "accepted" && offer.status !== "declined" && (
        <p className="mt-2 text-[13px] text-fg-2">Decide {relativeDays(offer.decide_by, today)}</p>
      )}
      <Link href={`/dashboard/offers?edit=${offer.id}`} className="mt-3 inline-block text-[13px] font-medium text-fg underline-offset-2 hover:underline">
        Compare offers →
      </Link>
    </Panel>
  );
}
