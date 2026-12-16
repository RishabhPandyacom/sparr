import type { Metadata } from "next";
import { Check, Minus } from "lucide-react";
import { PricingCards } from "@/components/mk/pricing-cards";
import { SectionHead } from "@/components/mk/section-head";
import { Faq } from "@/components/mk/faq";
import { FinalCta } from "@/components/mk/final-cta";
import { Reveal } from "@/components/mk/reveal";

export const metadata: Metadata = {
  title: "Pricing: free résumé builder, mock interviews & job tracker",
  description:
    "Start free with a résumé builder, career plan, application tracker and three mock interviews a month. Upgrade to Pro or Premium for more interview practice, every template and negotiation scripts.",
  alternates: { canonical: "/pricing" },
};

const ROWS: [string, string | boolean, string | boolean, string | boolean][] = [
  ["Mock interviews per month", "3", "30", "Unlimited"],
  ["Chat interview rounds", true, true, true],
  ["Multiple-choice and coding rounds", false, true, true],
  ["Résumé templates", "5", "All 38", "All 38"],
  ["PDF, Word, text, Markdown, HTML and JSON export", true, true, true],
  ["Cover letters", "1 per month", "Unlimited", "Unlimited"],
  ["Career plan and readiness score", true, true, true],
  ["Application tracker", true, true, true],
  ["Salary calculator", true, true, true],
  ["Salary negotiation scripts", false, false, true],
  ["Email and push reminders", false, false, true],
  ["Early access to the Auto-Apply Job Board", false, false, true],
];

function Cell({ v }: { v: string | boolean }) {
  if (v === true) return <Check className="mx-auto size-[18px] text-brand" strokeWidth={2.4} aria-label="Included" />;
  if (v === false) return <Minus className="mx-auto size-[18px] text-line-2" aria-label="Not included" />;
  return <span className="text-[14.5px] font-medium">{v}</span>;
}

export default function PricingPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden pb-8 pt-16 lg:pt-24">
        <div aria-hidden className="mk-grid absolute inset-x-0 top-0 -z-10 h-[420px]" />
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <SectionHead
            as="h1"
            eyebrow="Pricing"
            title={
              <>
                Simple pricing, priced by <span className="serif italic text-brand">practice.</span>
              </>
            }
            sub="Start free and upgrade only when you need more interview practice. No contracts, and your data is always yours to export."
          />
          <div className="mt-14">
            <PricingCards />
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-28">
        <div className="mx-auto max-w-[1000px] px-5 sm:px-8">
          <h2 className="text-center text-[28px] font-semibold tracking-[-0.035em] sm:text-[36px]">Compare plans</h2>
          <Reveal>
            <div className="mt-10 overflow-x-auto rounded-[22px] bg-white shadow-[0_0_0_1px_var(--color-line)]">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <caption className="sr-only">Feature comparison across Free, Pro and Premium plans</caption>
                <thead>
                  <tr className="border-b border-line text-[13px] uppercase tracking-[0.08em] text-fg-3">
                    <th scope="col" className="px-6 py-4 font-semibold">Feature</th>
                    {["Free", "Pro", "Premium"].map((h) => (
                      <th key={h} scope="col" className="px-4 py-4 text-center font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map(([label, a, b, c]) => (
                    <tr key={label} className="border-b border-line last:border-0">
                      <th scope="row" className="px-6 py-4 text-[14.5px] font-normal text-fg-2">{label}</th>
                      <td className="px-4 py-4 text-center"><Cell v={a} /></td>
                      <td className="px-4 py-4 text-center"><Cell v={b} /></td>
                      <td className="px-4 py-4 text-center"><Cell v={c} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </div>
      </section>

      <Faq />
      <FinalCta />
    </>
  );
}
