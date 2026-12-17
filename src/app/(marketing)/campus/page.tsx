import type { Metadata } from "next";
import { Check, X } from "lucide-react";
import { absoluteUrl } from "@/lib/site";
import { CAMPUS } from "@/lib/marketing/campus";
import { FaqBlock } from "@/components/mk/faq-block";
import { FinalCta } from "@/components/mk/final-cta";
import { JsonLd } from "@/components/mk/json-ld";
import { MkButton } from "@/components/mk/mk-button";
import { Reveal } from "@/components/mk/reveal";
import { SectionHead } from "@/components/mk/section-head";

export const metadata: Metadata = {
  title: CAMPUS.metaTitle,
  description: CAMPUS.metaDescription,
  alternates: { canonical: "/campus" },
};

export default function CampusPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
                { "@type": "ListItem", position: 2, name: "For campuses", item: absoluteUrl("/campus") },
              ],
            },
            {
              "@type": "FAQPage",
              mainEntity: CAMPUS.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
          ],
        }}
      />
      <section className="relative isolate overflow-hidden pb-16 pt-16 lg:pt-24">
        <div aria-hidden className="mk-grid absolute inset-x-0 top-0 -z-10 h-[420px]" />
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <SectionHead
            as="h1"
            eyebrow="For campuses"
            title={
              <>
                See how your cohort is doing, <span className="serif italic text-brand">with their consent.</span>
              </>
            }
            sub="Run a cohort for your course or careers team. Students choose whether to share their progress, and you get a placement report built from counts, never from their applications."
          />
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <MkButton href="/signup" variant="primary" size="lg" arrow>
              Create a cohort
            </MkButton>
            <MkButton href="/privacy" variant="secondary" size="lg">
              Read the privacy notice
            </MkButton>
          </div>
        </div>
      </section>

      <section aria-labelledby="sees-h" className="pb-20">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <h2 id="sees-h" className="sr-only">
            What admins see and never see
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Reveal className="h-full">
              <div className="h-full rounded-[22px] bg-mint p-7">
                <h3 className="text-[19px] font-semibold tracking-[-0.025em]">{CAMPUS.seesLabel}</h3>
                <ul className="mt-4 space-y-3">
                  {CAMPUS.sees.map((t) => (
                    <li key={t} className="flex gap-3 text-[15px] leading-[1.55] text-fg/80">
                      <Check className="mt-0.5 size-4 shrink-0 text-[#1f7a4d]" aria-hidden /> {t}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={0.06} className="h-full">
              <div className="h-full rounded-[22px] bg-white p-7 shadow-[0_0_0_1px_var(--color-line)]">
                <h3 className="text-[19px] font-semibold tracking-[-0.025em]">{CAMPUS.neverLabel}</h3>
                <ul className="mt-4 space-y-3">
                  {CAMPUS.never.map((t) => (
                    <li key={t} className="flex gap-3 text-[15px] leading-[1.55] text-fg/80">
                      <X className="mt-0.5 size-4 shrink-0 text-[#b4233c]" aria-hidden /> {t}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section aria-labelledby="how-h" className="border-t border-line bg-paper-2/50 py-20 lg:py-24">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <h2 id="how-h" className="text-[28px] font-semibold tracking-[-0.035em] sm:text-[34px]">
            How it works
          </h2>
          <ol className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {CAMPUS.steps.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 0.06} className="rounded-[22px] bg-white p-6 shadow-[0_0_0_1px_var(--color-line)]">
                <span className="text-[13px] font-semibold text-brand">Step {i + 1}</span>
                <h3 className="mt-2 text-[17px] font-semibold tracking-[-0.02em]">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-[1.6] text-fg-2">{s.body}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <FaqBlock id="campus-faq" heading="Questions" items={CAMPUS.faq} />
      <FinalCta />
    </>
  );
}
