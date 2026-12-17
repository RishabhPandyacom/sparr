"use client";

import { useEffect } from "react";
import { api } from "@/lib/api/client";

const KEY = "sparr:referral-claimed";

/**
 * People who signed up from a referral link carry the code in their account
 * metadata. Record it once, then stop. Renders nothing.
 */
export function ReferralClaim({ code }: { code: string | null }) {
  useEffect(() => {
    if (!code) return;
    try {
      if (localStorage.getItem(KEY)) return;
      localStorage.setItem(KEY, "1");
    } catch {
      return;
    }
    api("/api/referrals/claim", { method: "POST", json: { code } }).catch(() => {});
  }, [code]);
  return null;
}
