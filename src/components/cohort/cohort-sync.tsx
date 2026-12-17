"use client";

import { useEffect } from "react";
import { api } from "@/lib/api/client";

const KEY = "sparr:cohort-sync";
const EVERY_MS = 6 * 3_600_000;

/** Keeps the counts a member shares with a cohort fresh. Renders nothing. */
export function CohortSync({ active }: { active: boolean }) {
  useEffect(() => {
    if (!active) return;
    try {
      const last = Number(localStorage.getItem(KEY) ?? 0);
      if (Date.now() - last < EVERY_MS) return;
      localStorage.setItem(KEY, String(Date.now()));
    } catch {
      return;
    }
    api("/api/cohorts/sync", { method: "POST" }).catch(() => {});
  }, [active]);
  return null;
}
