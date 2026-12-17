"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { Check, Minus } from "lucide-react";
import { SectionHead } from "./section-head";

const CHECKS: {
  name: string;
  got: number;
  max: number;
  rows: { ok: boolean; title: string; detail: string; pts: string }[];
}[] = [
  {
    name: "Impact & evidence",
    got: 20,
    max: 26,
    rows: [
      {
        ok: false,
        title: "Only 40% of bullets contain a number",
        detail: "Aim for half. Attach a scale, percentage or dollar figure.",
        pts: "−4",
      },
      {
        ok: false,
        title: "25% of bullets don't start with an action verb",
        detail: "Lead with what you did: Led, Built, Cut, Shipped.",
        pts: "−2",
      },
    ],
  },
  {
    name: "Format & length",
    got: 11,
    max: 12,
    rows: [
      { ok: true, title: "About 1 page at the current type size", detail: "Within the one-to-two page range for a résumé.", pts: "±0" },
      {
        ok: false,
        title: "Two-column layout",
        detail: "Older ATS parsers can read columns out of order. Export the plain-text version too.",
        pts: "−1",
      },
    ],
  },
];

export function Transparency() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -20% 0px" });
  const reduce = useReducedMotion();

  return (
    <section className="relative isolate overflow-hidden bg-night py-24 text-white lg:py-32">
      <div
        aria-hidden
        className="absolute left-[-10%] top-[-20%] -z-10 h-[620px] w-[620px] rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(closest-side, #5b3df5, transparent)" }}
      />
      <div aria-hidden className="mk-noise absolute inset-0 -z-10 opacity-[0.06] mix-blend-overlay" />

      <div className="mx-auto grid max-w-[1200px] items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
        <div>
          <SectionHead
            dark
            align="left"
            eyebrow="No black box"
            title={
              <>
                Every score <span className="serif italic text-[#c9bcff]">shows its working.</span>
              </>
            }
            sub="Sparr's scoring is deterministic: the same résumé always gets the same result, and each point maps to a named check you can read. If it can't be verified, it isn't counted."
          />
          <ul className="mt-9 space-y-4">
            {[
              ["Deterministic", "No randomness and no drift. Edit a bullet, watch the number move for a reason."],
              ["Private", "Your content is not sent to an outside language model, advertiser or data broker."],
              ["Honest by default", "Where a number is missing, Sparr leaves a visible [add the result] prompt instead of inventing one."],
            ].map(([t, d]) => (
              <li key={t} className="flex gap-3.5">
                <span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#c9bcff]">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                <p className="text-[15.5px] leading-[1.6] text-white/65">
                  <span className="font-medium text-white">{t}.</span> {d}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div ref={ref} className="rounded-2xl bg-white p-2 shadow-[0_40px_100px_-30px_rgb(0,0,0,0.7)] ring-1 ring-white/10">
          <div className="rounded-xl bg-paper px-5 py-5 text-fg sm:px-6">
            <div className="flex items-center justify-between">
              <div className="text-[13px] font-semibold uppercase tracking-[0.1em] text-fg-3">Résumé score breakdown</div>
              <span className="rounded-full bg-paper-2 px-2.5 py-1 text-[11px] font-medium text-fg-2">Sample</span>
            </div>
            <div className="mt-5 space-y-6">
              {CHECKS.map((c, ci) => (
                <div key={c.name}>
                  <div className="mb-2 flex items-baseline justify-between">
                    <span className="text-[15px] font-semibold tracking-[-0.015em]">{c.name}</span>
                    <span className="text-[13px] tabular-nums text-fg-3">
                      <span className="font-semibold text-fg">{c.got}</span> / {c.max}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-paper-2">
                    <motion.div
                      className="h-full rounded-full bg-brand"
                      initial={{ width: reduce ? `${(c.got / c.max) * 100}%` : 0 }}
                      animate={{ width: inView || reduce ? `${(c.got / c.max) * 100}%` : 0 }}
                      transition={{ duration: 1.1, delay: 0.15 + ci * 0.2, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                  <ul className="mt-3 space-y-2">
                    {c.rows.map((r, i) => (
                      <motion.li
                        key={r.title}
                        className="flex items-start gap-3 rounded-lg bg-white px-3 py-2.5 text-[13.5px] leading-snug shadow-[0_0_0_1px_var(--color-line)]"
                        initial={reduce ? false : { opacity: 0, x: -8 }}
                        animate={inView || reduce ? { opacity: 1, x: 0 } : {}}
                        transition={{ duration: 0.5, delay: 0.4 + ci * 0.25 + i * 0.1 }}
                      >
                        <span
                          className={
                            "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full " +
                            (r.ok ? "bg-brand text-white" : "bg-butter text-[#8a6100]")
                          }
                        >
                          {r.ok ? <Check className="size-2.5" strokeWidth={3.5} /> : <Minus className="size-2.5" strokeWidth={3.5} />}
                        </span>
                        <span className="flex-1">
                          <span className="block font-medium text-fg">{r.title}</span>
                          <span className="mt-0.5 block text-fg-3">{r.detail}</span>
                        </span>
                        <span className="font-mono text-[12px] tabular-nums text-fg-3">{r.pts}</span>
                      </motion.li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
