import Link from "next/link";
import { TOOLS, toolHref } from "@/lib/marketing/tools";
import { Logo } from "./logo";

const COLS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "All features" },
      { href: "/features#track", label: "Application tracker" },
      { href: "/features#materials", label: "Résumé studio" },
      { href: "/features#practise", label: "Mock interviews" },
      { href: "/features#decide", label: "Network and offers" },
      { href: "/campus", label: "For campuses" },
    ],
  },
  {
    title: "Free tools",
    links: TOOLS.map((t) => ({ href: toolHref(t.slug), label: t.name })),
  },
  {
    title: "Company",
    links: [
      { href: "/pricing", label: "Pricing" },
      { href: "/waitlist", label: "Job board waitlist" },
      { href: "/#faq", label: "FAQ" },
    ],
  },
  {
    title: "Legal",
    links: [{ href: "/privacy", label: "Privacy notice" }],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-paper-2/60">
      <div className="mx-auto grid max-w-[1200px] gap-12 px-5 py-16 sm:px-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-[280px] text-[14px] leading-relaxed text-fg-2">
            The workspace for your job search. Build, practise, track and negotiate in one place.
          </p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <div className="text-[12px] font-semibold uppercase tracking-[0.1em] text-fg-3">{c.title}</div>
            <ul className="mt-4 space-y-2.5">
              {c.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-[14px] text-fg-2 transition-colors hover:text-fg">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-2 px-5 py-6 text-[13px] text-fg-3 sm:flex-row sm:px-8">
          <span>© {new Date().getFullYear()} Sparr. All rights reserved.</span>
          <span>Scores are rule-based and explained. Salary figures are estimates, not offers.</span>
        </div>
      </div>
    </footer>
  );
}
