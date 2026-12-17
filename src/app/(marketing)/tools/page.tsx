import type { Metadata } from "next";
import { TOOLS } from "@/lib/marketing/tools";
import { absoluteUrl } from "@/lib/site";
import { FinalCta } from "@/components/mk/final-cta";
import { JsonLd } from "@/components/mk/json-ld";
import { Reveal } from "@/components/mk/reveal";
import { SectionHead } from "@/components/mk/section-head";
import { ToolCard } from "@/components/mk/tools/tool-card";
import { toolHref } from "@/lib/marketing/tools";

export const metadata: Metadata = {
  title: "Free job search tools: ATS résumé checker, keyword finder, salary calculator",
  description:
    "Free tools for students and graduates: check your résumé against applicant tracking systems, find the keywords in a job ad, estimate a fair salary with a negotiation script, and draft a cover letter from your own experience. No sign-up.",
  alternates: { canonical: "/tools" },
};

export default function ToolsHub() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Free job search tools",
          itemListElement: TOOLS.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, url: absoluteUrl(toolHref(t.slug)) })),
        }}
      />
      <section className="relative isolate overflow-hidden pb-20 pt-16 lg:pt-24">
        <div aria-hidden className="mk-grid absolute inset-x-0 top-0 -z-10 h-[420px]" />
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <SectionHead
            as="h1"
            eyebrow="Free tools"
            title={
              <>
                Job search tools that <span className="serif italic text-brand">show their working.</span>
              </>
            }
            sub="Four free tools from inside Sparr, with no account needed. Each one explains how it reached its answer, and none of them invents facts about you."
          />
          <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2">
            {TOOLS.map((t, i) => (
              <Reveal key={t.slug} delay={i * 0.05} className="h-full">
                <ToolCard tool={t} headingLevel="h2" />
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <FinalCta />
    </>
  );
}
