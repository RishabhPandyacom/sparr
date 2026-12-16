import { MkButton } from "./mk-button";
import { Reveal } from "./reveal";

export function FinalCta() {
  return (
    <section className="bg-paper px-5 pb-24 sm:px-8 lg:pb-32">
      <Reveal>
        <div className="relative isolate mx-auto max-w-[1200px] overflow-hidden rounded-[32px] bg-night px-6 py-20 text-center text-white sm:px-12 lg:py-28">
          <div
            aria-hidden
            className="absolute left-1/2 top-[-40%] -z-10 h-[560px] w-[900px] -translate-x-1/2 rounded-full opacity-60 blur-3xl"
            style={{ background: "radial-gradient(closest-side, #5b3df5, transparent)" }}
          />
          <div aria-hidden className="mk-noise absolute inset-0 -z-10 opacity-[0.07] mix-blend-overlay" />
          <h2 className="mx-auto max-w-[800px] text-balance text-[38px] font-semibold leading-[1.04] tracking-[-0.045em] sm:text-[58px]">
            Make your next application your{" "}
            <span className="serif italic text-[#c9bcff]">best</span> one.
          </h2>
          <p className="mx-auto mt-6 max-w-[520px] text-[17px] leading-[1.6] text-white/65">
            Set up your career plan in minutes. Free to start, and your data is always yours to export or delete.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <MkButton href="/signup" variant="inverse" size="lg" arrow>
              Get started free
            </MkButton>
            <MkButton href="/pricing" variant="ghost" size="lg" className="text-white/80 hover:bg-white/10 hover:text-white">
              Compare plans
            </MkButton>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
