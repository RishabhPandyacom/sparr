/**
 * Marketing catalogue of plans. Prices and interview allowances mirror
 * `supabase/seed.sql` (subscription_plans) and are checked against it by
 * `plans.test.ts`, so the public page can never drift from the database seed.
 */
export type MarketingPlan = {
  slug: "free" | "pro" | "premium";
  name: string;
  priceCents: number;
  blurb: string;
  features: string[];
  cta: string;
  highlight?: boolean;
};

export const PLANS: MarketingPlan[] = [
  {
    slug: "free",
    name: "Free",
    priceCents: 0,
    blurb: "Everything you need to get a first draft and a first plan.",
    features: [
      "3 mock interviews a month",
      "Résumé builder with 5 templates",
      "1 cover letter a month",
      "Salary calculator",
      "Career plan and application tracker",
    ],
    cta: "Start free",
  },
  {
    slug: "pro",
    name: "Pro",
    priceCents: 1900,
    blurb: "For the season when you are applying everywhere.",
    features: [
      "30 mock interviews a month",
      "All 38 résumé and CV styles, with PDF export",
      "Unlimited cover letters",
      "Coding and multiple-choice interview rounds",
      "Detailed rubric feedback on every answer",
    ],
    cta: "Go Pro",
    highlight: true,
  },
  {
    slug: "premium",
    name: "Premium",
    priceCents: 4900,
    blurb: "For the final push, with no limits and early access.",
    features: [
      "Unlimited mock interviews",
      "Everything in Pro",
      "Salary negotiation scripts",
      "Early access to the Auto-Apply Job Board",
      "Email and push reminders",
    ],
    cta: "Go Premium",
  },
];

export function formatPrice(cents: number): string {
  return cents === 0 ? "$0" : `$${cents / 100}`;
}
