"use client";

import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { cn } from "@/lib/utils";
import { SectionHead } from "./section-head";
import { ScaledStage } from "./scaled-stage";
import {
  InterviewScreen,
  PlanScreen,
  ResumeScreen,
  SalaryScreen,
  SCREEN_H,
  SCREEN_W,
  TrackerScreen,
} from "./screens";

const STEPS = [
  {
    kicker: "Career plan",
    title: "Start with a plan, not a pile of tabs.",
    body: "Tell Sparr your target role, location and timeline. You get a readiness score, a salary range and a short, ordered list of what to do next, with every number explained.",
    Screen: PlanScreen,
  },
  {
    kicker: "Résumé studio",
    title: "A résumé that survives the ATS and the human.",
    body: "Pick from 38 résumé and CV styles, edit with a live, print-accurate preview, and see a score where every point traces to a named check. Export to PDF, Word, plain text, Markdown, HTML or JSON.",
    Screen: ResumeScreen,
  },
  {
    kicker: "Mock interviews",
    title: "Practise until the real one feels routine.",
    body: "Chat, multiple-choice and live coding rounds, each scored against a rubric you can read. Review every answer afterwards and see exactly where to tighten it.",
    Screen: InterviewScreen,
  },
  {
    kicker: "Application tracker",
    title: "Every application, one pipeline.",
    body: "Move roles from wishlist to offer on a board that keeps company, role, location, links and notes together, so nothing slips between tabs and spreadsheets.",
    Screen: TrackerScreen,
  },
  {
    kicker: "Salary negotiator",
    title: "Walk in knowing your number.",
    body: "See a salary range with every multiplier shown, then rehearse a six-line script for the conversation. No mystery maths, no made-up statistics.",
    Screen: SalaryScreen,
  },
] as const;

export function Showcase() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const i = Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length)));
    setActive((prev) => (prev === i ? prev : i));
  });

  const jump = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + ((i + 0.5) / STEPS.length) * span, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <section id="product" className="relative scroll-mt-16 bg-paper">
      <div className="mx-auto max-w-[1200px] px-5 pb-10 pt-8 sm:px-8 lg:pt-16">
        <SectionHead
          eyebrow="The product"
          title={
            <>
              One workspace. <span className="serif italic text-brand">Five</span> jobs it does well.
            </>
          }
          sub="Most people juggle a résumé builder, a spreadsheet, a notes app and a calculator. Sparr keeps the whole search connected."
        />
      </div>

      {/* Desktop: pinned, scroll-driven. */}
      <div ref={ref} className="relative hidden lg:block" style={{ height: `${STEPS.length * 85 + 40}vh` }}>
        <div className="sticky top-0 flex h-screen items-center">
          <div className="mx-auto grid w-full max-w-[1240px] grid-cols-[360px_1fr] items-center gap-12 px-8">
            <ol className="relative space-y-1">
              <span aria-hidden className="absolute bottom-3 left-[11px] top-3 w-px bg-line" />
              {STEPS.map((s, i) => (
                <li key={s.kicker}>
                  <button
                    type="button"
                    onClick={() => jump(i)}
                    aria-current={i === active}
                    className="relative flex w-full gap-4 rounded-xl py-3 pl-0 pr-2 text-left outline-none focus-visible:ring-4 focus-visible:ring-brand/25"
                  >
                    <span
                      className={cn(
                        "relative z-10 mt-1 flex size-[23px] shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums transition-all duration-300",
                        i === active
                          ? "bg-brand text-white shadow-[0_0_0_5px_rgb(91_61_245/0.15)]"
                          : i < active
                            ? "bg-fg text-white"
                            : "bg-white text-fg-3 shadow-[0_0_0_1px_var(--color-line-2)]",
                      )}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={cn(
                          "block text-[13px] font-semibold uppercase tracking-[0.1em] transition-colors duration-300",
                          i === active ? "text-brand" : "text-fg-3",
                        )}
                      >
                        {s.kicker}
                      </span>
                      <span
                        className={cn(
                          "mt-1 block text-[19px] font-semibold leading-[1.25] tracking-[-0.025em] transition-colors duration-300",
                          i === active ? "text-fg" : "text-fg-3",
                        )}
                      >
                        {s.title}
                      </span>
                      <span
                        className={cn(
                          "grid transition-[grid-template-rows,opacity] duration-500",
                          i === active ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                        )}
                      >
                        <span className="overflow-hidden">
                          <span className="block pt-2.5 text-[15px] leading-[1.65] text-fg-2">{s.body}</span>
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>

            <div className="relative">
              <div
                aria-hidden
                className="absolute -inset-6 -z-10 rounded-[32px] opacity-80 blur-2xl transition-colors duration-700"
                style={{
                  background: ["#e9e2ff", "#dbe9ff", "#ffe6d4", "#d9f2e2", "#fff0bf"][active],
                }}
              />
              <div className="relative" style={{ aspectRatio: `${SCREEN_W} / ${SCREEN_H}` }}>
                {STEPS.map(({ kicker, Screen }, i) => (
                  <motion.div
                    key={kicker}
                    className="absolute inset-0"
                    initial={false}
                    animate={{
                      opacity: i === active ? 1 : 0,
                      y: reduce ? 0 : i === active ? 0 : i < active ? -28 : 28,
                      scale: reduce ? 1 : i === active ? 1 : 0.985,
                      filter: reduce ? "none" : i === active ? "blur(0px)" : "blur(6px)",
                    }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    style={{ pointerEvents: i === active ? "auto" : "none" }}
                  >
                    <ScaledStage width={SCREEN_W} height={SCREEN_H}>
                      <Screen />
                    </ScaledStage>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile / tablet: simple stack. */}
      <div className="mx-auto max-w-[760px] space-y-16 px-5 pb-20 pt-6 sm:px-8 lg:hidden">
        {STEPS.map(({ kicker, title, body, Screen }) => (
          <article key={kicker}>
            <ScaledStage width={SCREEN_W} height={SCREEN_H}>
              <Screen />
            </ScaledStage>
            <div className="mt-6 text-[13px] font-semibold uppercase tracking-[0.1em] text-brand">{kicker}</div>
            <h3 className="mt-2 text-[24px] font-semibold leading-[1.2] tracking-[-0.03em]">{title}</h3>
            <p className="mt-3 text-[16px] leading-[1.65] text-fg-2">{body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
