"use client";

import { useState } from "react";
import { BellRing } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import type { Agenda, Network, Offer, ReminderPrefs } from "@/lib/api/types";
import { buildDigest, type Digest } from "@/lib/reminders/digest";
import { saveDigest } from "@/lib/reminders/actions";
import { MiniButton, inputCls } from "@/components/jobs/kit";

export function RemindersCard({ initial }: { initial: ReminderPrefs }) {
  const [prefs, setPrefs] = useState(initial);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");
  const [preview, setPreview] = useState<{ digest: Digest | null } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save(next: ReminderPrefs) {
    setPrefs(next);
    setSaved("saving");
    setError(null);
    try {
      await api("/api/reminders/prefs", { method: "PUT", json: next });
      setSaved("saved");
    } catch (e) {
      setSaved("idle");
      setError(e instanceof ApiError ? e.message : "Could not save.");
    }
  }

  async function build() {
    const [agenda, network, offers] = await Promise.all([
      api<Agenda>("/api/agenda"),
      api<Network>("/api/contacts"),
      api<Offer[]>("/api/offers"),
    ]);
    return buildDigest({ agenda, contacts: network.contacts, touches: network.touches, offers, prefs });
  }

  async function show() {
    setError(null);
    setNote(null);
    try {
      setPreview({ digest: await build() });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not build the digest.");
    }
  }

  async function sendNow() {
    if (!preview?.digest) return;
    const res = await saveDigest(preview.digest.title, preview.digest.text);
    setNote(
      res.sent
        ? "Sent to your notifications."
        : res.reason === "already-sent"
          ? "Today's digest is already in your notifications."
          : "Could not send it. Try again.",
    );
  }

  return (
    <section aria-labelledby="rem-h" className="rounded-2xl border border-line bg-white p-6 shadow-[0_1px_2px_rgb(23_21_18/0.04)]">
      <h2 id="rem-h" className="flex items-center gap-2 text-base font-semibold">
        <BellRing className="size-4 text-fg-3" aria-hidden /> Daily digest
      </h2>
      <p className="mt-1 text-sm text-fg-2">
        Once a day, when you open Sparr, a notification lists what needs you: interviews, tasks, deadlines, follow-ups and
        offer decisions. Nothing is sent when there is nothing to do. Email delivery is not switched on yet.
      </p>

      <div className="mt-4 grid gap-4">
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={prefs.daily_digest}
            onChange={(e) => void save({ ...prefs, daily_digest: e.target.checked })}
            className="mt-0.5 size-4 accent-[#5b3df5]"
          />
          <span>
            <span className="font-medium">Send me a daily digest</span>
            <span className="block text-[13px] text-fg-3">Built on this device, in your time zone.</span>
          </span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-[13px] font-medium text-fg-2">
            Look ahead
            <select
              className={inputCls}
              value={prefs.lead_days}
              onChange={(e) => void save({ ...prefs, lead_days: Number(e.target.value) })}
            >
              {[1, 2, 3, 5, 7].map((n) => (
                <option key={n} value={n}>
                  {n} day{n === 1 ? "" : "s"}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-3 self-end pb-2 text-sm">
            <input
              type="checkbox"
              checked={prefs.include_followups}
              onChange={(e) => void save({ ...prefs, include_followups: e.target.checked })}
              className="size-4 accent-[#5b3df5]"
            />
            Include people to follow up with
          </label>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <MiniButton tone="outline" onClick={() => void show()}>
          Preview today&apos;s digest
        </MiniButton>
        <span aria-live="polite" className="text-[13px] text-fg-3">
          {saved === "saving" ? "Saving…" : saved === "saved" ? "Saved" : ""}
        </span>
      </div>
      {preview && (
        <div className="mt-3 rounded-xl border border-line bg-paper p-4" data-testid="digest-preview">
          {preview.digest ? (
            <>
              <p className="text-sm font-semibold">{preview.digest.subject}</p>
              <ul className="mt-2 space-y-1 text-sm text-fg-2">
                {preview.digest.items.map((i, n) => (
                  <li key={n}>{i.text}</li>
                ))}
              </ul>
              <div className="mt-3">
                <MiniButton tone="solid" onClick={() => void sendNow()}>
                  Send it to my notifications
                </MiniButton>
              </div>
            </>
          ) : (
            <p className="text-sm text-fg-2">Nothing needs you in the next {prefs.lead_days} days. No digest would be sent.</p>
          )}
          {note && (
            <p role="status" className="mt-2 text-[13px] text-fg-3">
              {note}
            </p>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-[#b4233c]">
          {error}
        </p>
      )}
    </section>
  );
}
