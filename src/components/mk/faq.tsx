import { Plus } from "lucide-react";
import { FAQ } from "@/lib/marketing/faq";
import { Reveal } from "./reveal";
import { SectionHead } from "./section-head";
import { JsonLd } from "./json-ld";

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 bg-paper py-24 lg:py-32">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <div className="mx-auto grid max-w-[1100px] gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
        <SectionHead
          align="left"
          eyebrow="FAQ"
          title={
            <>
              Questions, <span className="serif italic text-brand">answered.</span>
            </>
          }
          sub="Straight answers about what Sparr does, what it costs and what happens to your data."
        />
        <Reveal>
          <div className="divide-y divide-line rounded-[22px] bg-white px-2 shadow-[0_0_0_1px_var(--color-line)]">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-5">
                <summary className="flex cursor-pointer items-center justify-between gap-6 py-5 text-[16.5px] font-medium tracking-[-0.015em] outline-none focus-visible:text-brand">
                  {f.q}
                  <Plus className="mk-chev size-[18px] shrink-0 text-fg-3 transition-transform duration-300" strokeWidth={1.8} />
                </summary>
                <p className="-mt-1 pb-6 pr-8 text-[15.5px] leading-[1.7] text-fg-2">{f.a}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
