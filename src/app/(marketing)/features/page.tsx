import type { Metadata } from "next";
import { absoluteUrl } from "@/lib/site";
import { FEATURE_GROUPS } from "@/lib/marketing/features";
import { FinalCta } from "@/components/mk/final-cta";
import { JsonLd } from "@/components/mk/json-ld";
import { MkButton } from "@/components/mk/mk-button";
import { Reveal } from "@/components/mk/reveal";
import { SectionHead } from "@/components/mk/section-head";

export const metadata: Metadata = {
  title: "Features: one workspace for the whole job search",
  description:
    "Track every application, build and tailor your résumé, rehearse interviews, keep your network warm, compare offers and see how your search is going. Everything Sparr does, in one place, explained plainly.",
  alternates: { canonical: "/features" },
};

const TINT = { mint: "bg-mint", sky: "bg-sky", butter: "bg-butter", peach: "bg-peach", lilac: "bg-lilac" } as const;

export default function FeaturesPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
            { "@type": "ListItem", position: 2, name: "Features", item: absoluteUrl("/features") },
          ],
        }}
      />
      <section className="relative isolate overflow-hidden pb-12 pt-16 lg:pt-24">
        <div aria-hidden className="mk-grid absolute inset-x-0 top-0 -z-10 h-[420px]" />
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <SectionHead
            as="h1"
            eyebrow="Features"
            title={
              <>
                Everything in a job search, <span className="serif italic text-brand">in one place.</span>
              </>
            }
            sub="From the first posting you save to the offer you weigh, each part works with the others. Every score has its working shown, and nothing is invented on your behalf."
          />
          <nav aria-label="Feature groups" className="mt-10 flex flex-wrap justify-center gap-2">
            {FEATURE_GROUPS.map((g) => (
              <a
                key={g.id}
                href={`#${g.id}`}
                className="rounded-full bg-white px-4 py-1.5 text-[14px] font-medium text-fg-2 shadow-[0_0_0_1px_var(--color-line)] transition-colors hover:text-fg hover:shadow-[0_0_0_1px_var(--color-line-2)]"
              >
                {g.title}
              </a>
            ))}
          </nav>
        </div>
      </section>

      {FEATURE_GROUPS.map((g) => (
        <section key={g.id} id={g.id} aria-labelledby={`${g.id}-h`} className="scroll-mt-20 py-10 lg:py-14">
          <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
            <div className="grid gap-8 lg:grid-cols-[320px_1fr] lg:gap-14">
              <div className="lg:sticky lg:top-24 lg:self-start">
                <span className={`inline-block size-3 rounded-full ${TINT[g.tint]}`} aria-hidden />
                <h2 id={`${g.id}-h`} className="mt-3 text-[28px] font-semibold leading-[1.1] tracking-[-0.035em]">
                  {g.title}
                </h2>
                <p className="mt-3 text-[15.5px] leading-[1.65] text-fg-2">{g.blurb}</p>
              </div>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {g.items.map((item, i) => (
                  <Reveal as="li" key={item.title} delay={i * 0.05} className="h-full">
                    <div className="h-full rounded-[22px] bg-white p-6 shadow-[0_0_0_1px_var(--color-line),0_1px_2px_rgb(23_21_18/0.03)]">
                      <h3 className="text-[17px] font-semibold tracking-[-0.02em]">{item.title}</h3>
                      <p className="mt-2 text-[15px] leading-[1.65] text-fg-2">{item.body}</p>
                    </div>
                  </Reveal>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ))}

      <section className="py-10">
        <div className="mx-auto flex max-w-[1160px] flex-col items-center gap-4 px-5 text-center sm:px-8">
          <p className="max-w-[560px] text-[16px] leading-[1.65] text-fg-2">
            Running a course or a careers team? Cohorts give you a placement report built only from what students choose to share.
          </p>
          <MkButton href="/campus" variant="secondary">
            See Sparr for campuses
          </MkButton>
        </div>
      </section>
      <FinalCta />
    </>
  );
}
