import { PricingCards } from "./pricing-cards";
import { SectionHead } from "./section-head";

export function PricingSection() {
  return (
    <section id="pricing" className="scroll-mt-16 bg-paper py-24 lg:py-32">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <SectionHead
          eyebrow="Pricing"
          title={
            <>
              Start free. Upgrade when you&apos;re <span className="serif italic text-brand">all in.</span>
            </>
          }
          sub="Priced by interview practice, not by seats or surprises. Cancel any time."
        />
        <div className="mt-14">
          <PricingCards />
        </div>
      </div>
    </section>
  );
}
