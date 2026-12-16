import { TOOLS } from "@/lib/marketing/tools";
import { MkButton } from "./mk-button";
import { Reveal } from "./reveal";
import { SectionHead } from "./section-head";
import { ToolCard } from "./tools/tool-card";

/** Landing-page band linking the free tools: useful on its own, and good internal linking. */
export function ToolsTeaser() {
  return (
    <section id="tools" className="scroll-mt-16 py-24 lg:py-32">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <SectionHead
          eyebrow="Free tools"
          title={
            <>
              Try it before you <span className="serif italic text-brand">sign up.</span>
            </>
          }
          sub="Four of Sparr's engines, free on the web with no account: check your résumé, read a job ad, price your next role and draft a cover letter."
        />
        <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map((t, i) => (
            <Reveal key={t.slug} delay={i * 0.05} className="h-full">
              <ToolCard tool={t} />
            </Reveal>
          ))}
        </div>
        <div className="mt-10 flex justify-center">
          <MkButton href="/tools" variant="secondary" arrow>
            All free tools
          </MkButton>
        </div>
      </div>
    </section>
  );
}
