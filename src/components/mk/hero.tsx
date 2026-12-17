"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Check } from "lucide-react";
import { MkButton } from "./mk-button";
import { ScaledStage } from "./scaled-stage";
import { SCREEN_H, SCREEN_W, TrackerScreen } from "./screens";

export function Hero() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const rotateX = useTransform(scrollY, [0, 520], [16, 0]);
  const scale = useTransform(scrollY, [0, 520], [0.94, 1]);
  const y = useTransform(scrollY, [0, 520], [0, -24]);

  const rise = (delay: number) => ({ style: { animationDelay: `${delay}s` } });

  return (
    // -mt-16 tucks the section under the transparent header bar (h-16).
    <section
      id="top"
      className="relative isolate -mt-16 overflow-hidden bg-[#0a0a0d] pb-10 pt-[104px] text-white sm:pt-[136px]"
    >
      <div aria-hidden className="mk-beams pointer-events-none absolute inset-x-0 top-0 -z-10 h-[760px]" />
      <div aria-hidden className="mk-grain pointer-events-none absolute inset-0 -z-10" />
      {/* The dark fades into the page so the product screen appears to rise out of it. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[300px] bg-gradient-to-b from-transparent to-paper"
      />

      <div className="mx-auto max-w-[1200px] px-5 text-center sm:px-8">
        <a
          style={rise(0).style}
          href="#product"
          className="mk-rise inline-flex items-center gap-2.5 border border-white/20 bg-white/[0.04] px-3 py-1.5 font-mono text-[11.5px] uppercase tracking-[0.08em] text-white/75 transition-colors hover:border-white/40 hover:text-white"
        >
          <span className="size-1.5 rounded-full bg-[#b9a8ff] mk-pulse" aria-hidden />
          <span className="sm:hidden">Free · students and early-career</span>
          <span className="hidden sm:inline">Free · for students and early-career job seekers</span>
        </a>

        <h1
          style={rise(0.06).style}
          className="mk-rise mx-auto mt-7 max-w-[900px] text-balance text-[44px] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-[64px] lg:text-[78px]"
        >
          Everything for the job hunt, in one{" "}
          <span className="serif italic text-[#b9a8ff]">calm</span> workspace.
        </h1>

        <p
          style={rise(0.14).style}
          className="mk-rise mx-auto mt-6 max-w-[640px] text-pretty text-[17px] leading-[1.6] text-white/65 sm:text-[19px]"
        >
          Build an ATS-friendly résumé, practise mock interviews with scored feedback, track every
          application and know your salary range before you negotiate. Sparr shows its working at every
          step.
        </p>

        <div style={rise(0.22).style} className="mk-rise mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <MkButton href="/signup" variant="onDark" size="lg" arrow>
            Get started free
          </MkButton>
          <MkButton href="#product" variant="outlineDark" size="lg">
            See how it works
          </MkButton>
        </div>

        <ul
          style={rise(0.3).style}
          className="mk-rise mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13.5px] text-white/60"
        >
          {["Free to start", "No credit card", "Export or delete your data any time"].map((t) => (
            <li key={t} className="flex items-center gap-1.5">
              <Check className="size-3.5 text-[#b9a8ff]" strokeWidth={2.6} /> {t}
            </li>
          ))}
        </ul>
      </div>

      <div
        className="mk-rise relative mx-auto mt-14 max-w-[1120px] px-4 sm:px-8"
        style={{ perspective: 1800, animationDelay: "0.35s" }}
      >
        <motion.div style={reduce ? undefined : { rotateX, scale, y, transformOrigin: "50% 0%" }}>
          <div className="rounded-[20px] shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_40px_120px_-30px_rgb(185_168_255/0.35)]">
            <ScaledStage width={SCREEN_W} height={SCREEN_H}>
              <TrackerScreen />
            </ScaledStage>
          </div>
        </motion.div>
        <p className="mt-5 text-center text-[12.5px] text-fg-3">
          Illustrative sample data. Your pipeline, your numbers.
        </p>
      </div>
    </section>
  );
}
