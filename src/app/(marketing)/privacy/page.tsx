import type { Metadata } from "next";
import { PRIVACY_NOTICE_VERSION } from "@/lib/privacy";
import { PRIVACY_SECTIONS } from "@/lib/marketing/privacy-notice";

export const metadata: Metadata = {
  title: "Privacy notice",
  description:
    "What Sparr collects, why, where it is stored, what you can choose to share with a cohort or on a public profile, and how to export or permanently delete your data.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-[760px] px-5 py-16 sm:px-8 lg:py-24">
      <div className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-brand">Legal</div>
      <h1 className="mt-4 text-[40px] font-semibold leading-[1.05] tracking-[-0.045em] sm:text-[52px]">Privacy notice</h1>
      <p className="mt-4 text-[15px] leading-relaxed text-fg-3">
        Version {PRIVACY_NOTICE_VERSION}. Written to follow the spirit of the Australian Privacy Principles: collect only
        what is needed, say why, and let people see and erase it.
      </p>
      <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-2">
        {PRIVACY_SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="rounded-full bg-white px-3.5 py-1.5 text-[13.5px] font-medium text-fg-2 shadow-[0_0_0_1px_var(--color-line)] hover:text-fg"
          >
            {s.title}
          </a>
        ))}
      </nav>
      <div className="mt-10 divide-y divide-line rounded-[22px] bg-white shadow-[0_0_0_1px_var(--color-line)]">
        {PRIVACY_SECTIONS.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="grid scroll-mt-20 gap-3 px-6 py-6 sm:grid-cols-[200px_1fr] sm:gap-8">
            <h2 id={`${s.id}-h`} className="text-[15.5px] font-semibold tracking-[-0.015em]">
              {s.title}
            </h2>
            <div className="space-y-3 text-[15.5px] leading-[1.7] text-fg-2">
              {s.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
              {s.points && (
                <ul className="list-disc space-y-2 pl-5 marker:text-fg-3">
                  {s.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
