"use client";

import { useState } from "react";
import { CalendarDays, Check, Copy, RefreshCw } from "lucide-react";
import { API_URL, api, ApiError } from "@/lib/api/client";
import { MiniButton } from "@/components/jobs/kit";
import { ConfirmDialog } from "@/components/network/confirm";

export const feedUrl = (token: string) => `${API_URL}/api/calendar/feed/${token}.ics`;

export function CalendarCard({ initialToken }: { initialToken: string | null }) {
  const [token, setToken] = useState(initialToken);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"rotate" | "off" | null>(null);

  async function make() {
    setBusy(true);
    setError(null);
    try {
      setToken((await api<{ token: string }>("/api/calendar/feed", { method: "POST" })).token);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not create the link.");
    } finally {
      setBusy(false);
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Copy failed. Select the link and copy it yourself.");
    }
  }

  return (
    <section aria-labelledby="cal-h" className="rounded-2xl border border-line bg-white p-6 shadow-[0_1px_2px_rgb(23_21_18/0.04)]">
      <h2 id="cal-h" className="flex items-center gap-2 text-base font-semibold">
        <CalendarDays className="size-4 text-fg-3" aria-hidden /> Calendar feed
      </h2>
      <p className="mt-1 text-sm text-fg-2">
        Interviews, application deadlines, task due dates, offer decision dates and the follow-up dates you set,
        in Google Calendar, Apple Calendar or Outlook. It updates itself.
      </p>
      {token ? (
        <div className="mt-4 grid gap-3">
          <label className="grid gap-1.5 text-[13px] font-medium text-fg-2">
            Subscription link
            <input readOnly value={feedUrl(token)} onFocus={(e) => e.currentTarget.select()} className="h-9 w-full rounded-lg border border-line-2 bg-paper px-3 font-mono text-[12.5px] text-fg" />
          </label>
          <div className="flex flex-wrap gap-2">
            <MiniButton tone="solid" onClick={() => void copy(feedUrl(token))}>
              {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}
            </MiniButton>
            <a
              href={feedUrl(token).replace(/^https?:/, "webcal:")}
              className="inline-flex h-8 items-center rounded-full border border-line-2 bg-white px-3 text-[13px] font-medium hover:bg-paper"
            >
              Open in calendar app
            </a>
            <MiniButton tone="outline" onClick={() => setConfirm("rotate")}>
              <RefreshCw /> New link
            </MiniButton>
            <MiniButton onClick={() => setConfirm("off")}>Turn off</MiniButton>
          </div>
          <p className="text-[13px] text-fg-3">
            Anyone with this link can see these dates, so treat it like a password. A new link stops the old one working.
          </p>
        </div>
      ) : (
        <div className="mt-4">
          <MiniButton tone="solid" disabled={busy} onClick={() => void make()}>
            Create a private link
          </MiniButton>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-[#b4233c]">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(v) => !v && setConfirm(null)}
        title={confirm === "off" ? "Turn the calendar feed off?" : "Replace the link?"}
        description={
          confirm === "off"
            ? "Calendars subscribed to the current link stop updating. You can create a new link any time."
            : "Calendars subscribed to the current link stop updating until you subscribe with the new one."
        }
        confirmLabel={confirm === "off" ? "Turn off" : "Replace link"}
        onConfirm={async () => {
          if (confirm === "off") {
            await api("/api/calendar/feed", { method: "DELETE" });
            setToken(null);
          } else await make();
        }}
      />
    </section>
  );
}
