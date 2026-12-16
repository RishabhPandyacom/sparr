"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Check } from "lucide-react";
import { MkButton } from "./mk-button";
import { ScaledStage } from "./scaled-stage";
import { SCREEN_H, SCREEN_W, TrackerScreen } from "./screens";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const rotateX = useTransform(scrollY, [0, 520], [16, 0]);
  const scale = useTransform(scrollY, [0, 520], [0.94, 1]);
  const y = useTransform(scrollY, [0, 520], [0, -24]);

  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.8, delay, ease },
        };

  return (
    <section id="top" className="relative isolate overflow-hidden pb-10 pt-10 sm:pt-16">
      <div aria-hidden className="mk-grid absolute inset-x-0 top-0 -z-10 h-[620px]" />
      <div
        aria-hidden
        className="absolute left-1/2 top-[-120px] -z-10 h-[520px] w-[920px] -translate-x-1/2 rounded-full opacity-70 blur-3xl"
        style={{
          background:
            "radial-gradient(closest-side, rgb(233 226 255 / 0.95), rgb(255 230 212 / 0.5) 55%, transparent 75%)",
        }}
      />

      <div className="mx-auto max-w-[1200px] px-5 text-center sm:px-8">
        <motion.a
          {...rise(0)}
          href="#product"
          className="inline-flex items-center gap-2 rounded-full bg-white py-1.5 pl-2 pr-3.5 text-[13px] font-medium text-fg-2 shadow-[0_0_0_1px_var(--color-line-2),0_1px_2px_rgb(23_21_18/0.04)] transition-shadow hover:shadow-[0_0_0_1px_var(--color-brand),0_4px_14px_-4px_rgb(91_61_245/0.35)]"
        >
          <span className="size-1.5 rounded-full bg-brand mk-pulse" aria-hidden />
          For students and early-career job seekers
          <span aria-hidden className="text-fg-3">→</span>
        </motion.a>

        <motion.h1
          {...rise(0.06)}
          className="mx-auto mt-6 max-w-[900px] text-balance text-[44px] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-[64px] lg:text-[78px]"
        >
          Everything for the job hunt, in one{" "}
          <span className="serif italic text-brand">calm</span> workspace.
        </motion.h1>

        <motion.p
          {...rise(0.14)}
          className="mx-auto mt-6 max-w-[640px] text-pretty text-[17px] leading-[1.6] text-fg-2 sm:text-[19px]"
        >
          Build an ATS-friendly résumé, practise mock interviews with scored feedback, track every
          application and know your salary range before you negotiate. Sparr shows its working at every
          step.
        </motion.p>

        <motion.div {...rise(0.22)} className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <MkButton href="/signup" variant="brand" size="lg" arrow>
            Get started free
          </MkButton>
          <MkButton href="#product" variant="secondary" size="lg">
            See how it works
          </MkButton>
        </motion.div>

        <motion.ul
          {...rise(0.3)}
          className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13.5px] text-fg-3"
        >
          {["Free to start", "No credit card", "Export or delete your data any time"].map((t) => (
            <li key={t} className="flex items-center gap-1.5">
              <Check className="size-3.5 text-brand" strokeWidth={2.6} /> {t}
            </li>
          ))}
        </motion.ul>
      </div>

      <div className="relative mx-auto mt-14 max-w-[1120px] px-4 sm:px-8" style={{ perspective: 1800 }}>
        <motion.div
          style={reduce ? undefined : { rotateX, scale, y, transformOrigin: "50% 0%" }}
          initial={reduce ? false : { opacity: 0, y: 40 }}
          animate={reduce ? undefined : { opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.35, ease }}
        >
          <ScaledStage width={SCREEN_W} height={SCREEN_H}>
            <TrackerScreen />
          </ScaledStage>
        </motion.div>
        <p className="mt-5 text-center text-[12.5px] text-fg-3">
          Illustrative sample data. Your pipeline, your numbers.
        </p>
      </div>
    </section>
  );
}
