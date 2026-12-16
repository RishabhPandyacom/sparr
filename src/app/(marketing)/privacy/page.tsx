import type { Metadata } from "next";
import { PRIVACY_NOTICE_VERSION } from "@/lib/privacy";

export const metadata: Metadata = {
  title: "Privacy notice",
  description:
    "What Sparr collects, why, where it is stored, who can see it, and how to export or permanently delete your data.",
  alternates: { canonical: "/privacy" },
};

const rows: [string, string][] = [
  ["What we collect", "Your name and email, and the career details you type in: résumé content, target role, location, salary figures and job applications."],
  ["Why", "Only to run the tools you use: the readiness score, salary estimate, negotiation script, action plan and application tracker."],
  ["Where it lives", "A managed PostgreSQL database (Supabase). Row-level security means one account can only read its own rows. The API forwards your sign-in token, so the database itself enforces this, not just application code."],
  ["Who sees it", "You. Sparr's tools are rule-based: your content is not sent to any external AI model, advertiser or data broker."],
  ["Your rights", "Download everything we hold as JSON, or permanently delete your account and all of its data, any time from Settings → Privacy & data."],
  ["Keeping it small", "Salary and résumé inputs are optional. Estimates are indicative only and are never a promise of an offer."],
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-[760px] px-5 py-16 sm:px-8 lg:py-24">
      <div className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-brand">Legal</div>
      <h1 className="mt-4 text-[40px] font-semibold leading-[1.05] tracking-[-0.045em] sm:text-[52px]">Privacy notice</h1>
      <p className="mt-4 text-[15px] leading-relaxed text-fg-3">
        Version {PRIVACY_NOTICE_VERSION}. Written to follow the spirit of the Australian Privacy Principles: collect only
        what is needed, say why, and let people see and erase it.
      </p>
      <dl className="mt-12 divide-y divide-line rounded-[22px] bg-white shadow-[0_0_0_1px_var(--color-line)]">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-2 px-6 py-6 sm:grid-cols-[200px_1fr] sm:gap-8">
            <dt className="text-[15.5px] font-semibold tracking-[-0.015em]">{k}</dt>
            <dd className="text-[15.5px] leading-[1.7] text-fg-2">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
