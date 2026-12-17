"use client";

import { useEffect } from "react";
import { api } from "@/lib/api/client";
import type { Agenda, Network, Offer, ReminderPrefs } from "@/lib/api/types";
import { buildDigest } from "@/lib/reminders/digest";
import { saveDigest } from "@/lib/reminders/actions";
import { todayYmd } from "@/lib/jobs/dates";

const KEY = "sparr:digest-day";

/** Builds and files today's digest once per day for people who switched it on. Renders nothing. */
export function DigestRunner({ enabled, prefs }: { enabled: boolean; prefs: ReminderPrefs }) {
  useEffect(() => {
    if (!enabled) return;
    const today = todayYmd();
    try {
      if (localStorage.getItem(KEY) === today) return;
    } catch {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const [agenda, network, offers] = await Promise.all([
          api<Agenda>("/api/agenda"),
          api<Network>("/api/contacts"),
          api<Offer[]>("/api/offers"),
        ]);
        if (cancelled) return;
        const digest = buildDigest({ agenda, contacts: network.contacts, touches: network.touches, offers, prefs });
        if (digest) await saveDigest(digest.title, digest.text);
        localStorage.setItem(KEY, today);
      } catch {
        /* a missed digest is retried on the next visit */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled, prefs]);
  return null;
}
