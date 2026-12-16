import type { Metadata } from "next";
import { Check } from "lucide-react";
import { Logo } from "@/components/mk/logo";
import { ScaledStage } from "@/components/mk/scaled-stage";
import { PlanScreen, SCREEN_H, SCREEN_W } from "@/components/mk/screens";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mk grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-12 lg:px-16">
        <header>
          <Logo />
        </header>
        <main className="flex flex-1 items-center">
          <div className="mx-auto w-full max-w-[400px] py-12">{children}</div>
        </main>
        <footer className="text-[12.5px] leading-relaxed text-fg-3">
          Rule-based and private. Export or delete your data any time.
        </footer>
      </div>

      <aside aria-label="About Sparr" className="relative hidden overflow-hidden bg-night text-white lg:flex lg:flex-col lg:justify-center lg:px-14">
        <div
          aria-hidden
          className="absolute -right-24 -top-24 h-[520px] w-[520px] rounded-full opacity-50 blur-3xl"
          style={{ background: "radial-gradient(closest-side, #5b3df5, transparent)" }}
        />
        <div aria-hidden className="mk-noise absolute inset-0 opacity-[0.07] mix-blend-overlay" />
        <div className="relative">
          <h2 className="max-w-[460px] text-balance text-[38px] font-semibold leading-[1.06] tracking-[-0.04em]">
            Your whole job search, <span className="serif italic text-[#c9bcff]">connected.</span>
          </h2>
          <ul className="mt-7 space-y-3.5 text-[15.5px] text-white/70">
            {[
              "A career plan with a score you can audit",
              "38 résumé and CV styles, six export formats",
              "Mock interviews scored on a readable rubric",
              "One pipeline for every application",
            ].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span className="flex size-5 items-center justify-center rounded-full bg-white/10 text-[#c9bcff]">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-12 w-[135%]">
            <ScaledStage width={SCREEN_W} height={SCREEN_H}>
              <PlanScreen />
            </ScaledStage>
          </div>
        </div>
      </aside>
    </div>
  );
}
