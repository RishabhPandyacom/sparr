import Link from "next/link";
import { ChevronRight, Lock } from "lucide-react";
import { absoluteUrl, SITE } from "@/lib/site";
import { TOOLS, toolHref, type ToolInfo } from "@/lib/marketing/tools";
import { FinalCta } from "../final-cta";
import { JsonLd } from "../json-ld";
import { Reveal } from "../reveal";
import { ToolCard } from "./tool-card";

/**
 * The frame every free tool shares: hero, the tool itself, how it works, an
 * FAQ (with FAQPage structured data) and links to the other tools. The tool is
 * a client island passed in as children; everything else renders statically.
 */
export function ToolPage({ tool, privacy, children }: { tool: ToolInfo; privacy: string; children: React.ReactNode }) {
  const url = absoluteUrl(toolHref(tool.slug));
  const others = TOOLS.filter((t) => t.slug !== tool.slug);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebApplication",
              name: `${tool.name} by ${SITE.name}`,
              url,
              description: tool.metaDescription,
              applicationCategory: "BusinessApplication",
              operatingSystem: "Any",
              isAccessibleForFree: true,
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
                { "@type": "ListItem", position: 2, name: "Free tools", item: absoluteUrl("/tools") },
                { "@type": "ListItem", position: 3, name: tool.name, item: url },
              ],
            },
            {
              "@type": "FAQPage",
              mainEntity: tool.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
          ],
        }}
      />

      <section className="relative isolate overflow-hidden pb-10 pt-12 lg:pt-16">
        <div aria-hidden className="mk-grid absolute inset-x-0 top-0 -z-10 h-[360px]" />
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5 text-[13px] text-fg-3">
              <li><Link href="/tools" className="hover:text-fg">Free tools</Link></li>
              <li aria-hidden><ChevronRight className="size-3.5" /></li>
              <li aria-current="page" className="text-fg-2">{tool.name}</li>
            </ol>
          </nav>
          <h1 className="mt-5 max-w-[820px] text-balance text-[34px] font-semibold leading-[1.06] tracking-[-0.04em] text-fg sm:text-[46px]">
            {tool.heading}
          </h1>
          <p className="mt-4 max-w-[680px] text-pretty text-[17px] leading-[1.6] text-fg-2">{tool.lede}</p>
          <p className="mt-4 inline-flex items-center gap-2 text-[13.5px] text-fg-3">
            <Lock className="size-3.5" aria-hidden /> Free, no sign-up. {privacy}
          </p>
        </div>
      </section>

      <section aria-label={tool.name} className="pb-20">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">{children}</div>
      </section>

      <section aria-labelledby="how" className="border-t border-line bg-paper-2/50 py-20 lg:py-24">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <h2 id="how" className="text-[28px] font-semibold tracking-[-0.035em] text-fg sm:text-[34px]">How it works</h2>
          <ol className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {tool.steps.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 0.06} className="rounded-[22px] bg-white p-6 shadow-[0_0_0_1px_var(--color-line)]">
                <span className="text-[13px] font-semibold text-brand">Step {i + 1}</span>
                <h3 className="mt-2 text-[17px] font-semibold tracking-[-0.02em] text-fg">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-[1.6] text-fg-2">{s.body}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="tool-faq" className="py-20 lg:py-24">
        <div className="mx-auto grid max-w-[1160px] gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
          <h2 id="tool-faq" className="text-[28px] font-semibold tracking-[-0.035em] text-fg sm:text-[34px]">Questions</h2>
          <div className="divide-y divide-line rounded-[22px] bg-white px-2 shadow-[0_0_0_1px_var(--color-line)]">
            {tool.faq.map((f) => (
              <details key={f.q} className="group px-5">
                <summary className="cursor-pointer py-5 text-[16px] font-medium tracking-[-0.015em] text-fg outline-none focus-visible:text-brand">
                  {f.q}
                </summary>
                <p className="-mt-1 pb-6 pr-6 text-[15px] leading-[1.7] text-fg-2">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="more-tools" className="pb-24">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <h2 id="more-tools" className="text-[22px] font-semibold tracking-[-0.03em] text-fg">More free tools</h2>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {others.map((t) => <ToolCard key={t.slug} tool={t} />)}
          </div>
        </div>
      </section>

      <FinalCta />
    </>
  );
}
