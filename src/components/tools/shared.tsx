"use client";

import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export const panel = "rounded-[20px] bg-white p-5 shadow-[0_0_0_1px_var(--color-line)] sm:p-6";
export const fieldLabel = "text-[14px] font-medium text-fg";
export const textArea =
  "w-full resize-y rounded-xl border border-line-2 bg-white px-3.5 py-3 text-[14.5px] leading-[1.6] text-fg outline-none transition-[border,box-shadow] placeholder:text-fg-3 focus:border-fg focus:ring-4 focus:ring-fg/[0.06]";
export const textInput =
  "h-11 w-full rounded-xl border border-line-2 bg-white px-3.5 text-[14.5px] text-fg outline-none transition-[border,box-shadow] placeholder:text-fg-3 focus:border-fg focus:ring-4 focus:ring-fg/[0.06]";

export function StatusIcon({ status }: { status: "pass" | "warn" | "fail" }) {
  if (status === "pass") return <CheckCircle2 className="size-[18px] shrink-0 text-[#1f7a4d]" aria-label="Pass" />;
  if (status === "warn") return <AlertTriangle className="size-[18px] shrink-0 text-[#9a6700]" aria-label="Worth fixing" />;
  return <XCircle className="size-[18px] shrink-0 text-[#b4233c]" aria-label="Problem" />;
}

export function Score({ label, value, note }: { label: string; value: number; note: string }) {
  const tone = value >= 80 ? "bg-mint" : value >= 60 ? "bg-butter" : "bg-peach";
  return (
    <div className="rounded-2xl border border-line p-4">
      <div className="text-[13px] font-medium text-fg-2">{label}</div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="text-[34px] font-semibold tracking-[-0.04em] text-fg">{value}</span>
        <span className="text-[14px] text-fg-3">/100</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-2">
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${value}%` }} />
      </div>
      <p className="mt-2 text-[13px] leading-snug text-fg-3">{note}</p>
    </div>
  );
}

export function Chips({ items, tone }: { items: string[]; tone: "match" | "miss" | "plain" }) {
  if (!items.length) return <p className="text-[13.5px] text-fg-3">None.</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((t) => (
        <li
          key={t}
          className={cn(
            "rounded-full px-2.5 py-1 text-[13px]",
            tone === "match" && "bg-mint text-fg",
            tone === "miss" && "bg-white text-fg-2 shadow-[0_0_0_1px_var(--color-line-2)]",
            tone === "plain" && "bg-paper-2 text-fg",
          )}
        >
          {t}
        </li>
      ))}
    </ul>
  );
}

/**
 * Move focus to the results for screen readers without yanking the page.
 * Scrolls only when the results start below the fold (phone layout, where
 * they sit under the form).
 */
export function revealResults(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.focus({ preventScroll: true });
  if (el.getBoundingClientRect().top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: "smooth", block: "start" });
}
