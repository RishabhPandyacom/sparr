import type { Metadata } from "next";
import { SITE, absoluteUrl } from "@/lib/site";
import { Hero } from "@/components/mk/hero";
import { FactsStrip } from "@/components/mk/facts-strip";
import { Showcase } from "@/components/mk/showcase";
import { Transparency } from "@/components/mk/transparency";
import { Bento } from "@/components/mk/bento";
import { Audience } from "@/components/mk/audience";
import { ToolsTeaser } from "@/components/mk/tools-teaser";
import { PricingSection } from "@/components/mk/pricing-section";
import { Faq } from "@/components/mk/faq";
import { FinalCta } from "@/components/mk/final-cta";
import { JsonLd } from "@/components/mk/json-ld";

export const metadata: Metadata = {
  title: { absolute: "Sparr: Résumé builder, mock interviews & job application tracker" },
  description: SITE.description,
  alternates: { canonical: "/" },
};

export default function LandingPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": absoluteUrl("/#org"),
              name: SITE.name,
              url: SITE.url,
              logo: absoluteUrl("/icon.svg"),
            },
            {
              "@type": "WebSite",
              "@id": absoluteUrl("/#site"),
              url: SITE.url,
              name: SITE.name,
              publisher: { "@id": absoluteUrl("/#org") },
            },
            {
              "@type": "SoftwareApplication",
              name: SITE.name,
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web",
              description: SITE.description,
              url: SITE.url,
              offers: [
                { "@type": "Offer", name: "Free", price: "0", priceCurrency: "USD" },
                { "@type": "Offer", name: "Pro", price: "19", priceCurrency: "USD" },
                { "@type": "Offer", name: "Premium", price: "49", priceCurrency: "USD" },
              ],
            },
          ],
        }}
      />
      <Hero />
      <FactsStrip />
      <Showcase />
      <Transparency />
      <Bento />
      <Audience />
      <ToolsTeaser />
      <PricingSection />
      <Faq />
      <FinalCta />
    </>
  );
}
