import { Check } from "lucide-react";
import { PLANS, formatPrice } from "@/lib/marketing/plans";
import { MkButton } from "./mk-button";
import { Reveal } from "./reveal";
import { cn } from "@/lib/utils";

export function PricingCards() {
  return (
    <div className="mx-auto grid max-w-[1080px] gap-4 md:grid-cols-3">
      {PLANS.map((p, i) => (
        <Reveal key={p.slug} delay={i * 0.07} className="h-full">
          <div
            className={cn(
              "relative flex h-full flex-col rounded-[24px] p-7",
              p.highlight
                ? "bg-night text-white shadow-[0_30px_70px_-24px_rgb(23_21_18/0.55)]"
                : "bg-white shadow-[0_0_0_1px_var(--color-line),0_1px_2px_rgb(23_21_18/0.03)]",
            )}
          >
            {p.highlight && (
              <span className="absolute right-6 top-6 rounded-full bg-brand px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-white">
                Most popular
              </span>
            )}
            <div className="text-[15px] font-semibold tracking-[-0.01em]">{p.name}</div>
            <div className="mt-5 flex items-baseline gap-1.5">
              <span className="text-[48px] font-semibold leading-none tracking-[-0.05em]">{formatPrice(p.priceCents)}</span>
              <span className={cn("text-[14px]", p.highlight ? "text-white/55" : "text-fg-3")}>
                {p.priceCents === 0 ? "forever" : "per month"}
              </span>
            </div>
            <p className={cn("mt-4 min-h-[48px] text-[14.5px] leading-[1.6]", p.highlight ? "text-white/65" : "text-fg-2")}>
              {p.blurb}
            </p>
            <MkButton
              href="/signup"
              variant={p.highlight ? "brand" : "secondary"}
              size="lg"
              className="mt-6 w-full"
            >
              {p.cta}
            </MkButton>
            <ul className="mt-7 space-y-3.5">
              {p.features.map((f) => (
                <li key={f} className={cn("flex gap-3 text-[14.5px] leading-snug", p.highlight ? "text-white/80" : "text-fg-2")}>
                  <Check className={cn("mt-0.5 size-4 shrink-0", p.highlight ? "text-[#b6a6ff]" : "text-brand")} strokeWidth={2.6} />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      ))}
    </div>
  );
}
