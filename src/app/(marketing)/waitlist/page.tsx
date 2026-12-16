import type { Metadata } from "next";
import { Check } from "lucide-react";
import { MkButton } from "@/components/mk/mk-button";

export const metadata: Metadata = {
  title: "Auto-Apply Job Board waitlist",
  description:
    "Join the waitlist for Sparr's job board that reads your profile, finds roles worth your time and prepares the application with you.",
  alternates: { canonical: "/waitlist" },
};

export default function WaitlistPage() {
  return (
    <section className="relative isolate overflow-hidden">
      <div aria-hidden className="mk-grid absolute inset-x-0 top-0 -z-10 h-[420px]" />
      <div className="mx-auto flex max-w-[720px] flex-col items-center px-5 py-24 text-center sm:px-8 lg:py-32">
        <div className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-brand">Early access</div>
        <h1 className="mt-4 text-balance text-[40px] font-semibold leading-[1.05] tracking-[-0.045em] sm:text-[56px]">
          The job board that does the <span className="serif italic text-brand">legwork.</span>
        </h1>
        <p className="mt-6 max-w-[560px] text-[17px] leading-[1.65] text-fg-2">
          We&apos;re building a board that reads your profile, surfaces roles worth your time and helps you prepare each
          application. Join the waitlist and early members get first access when it opens.
        </p>
        <ul className="mt-8 space-y-3 text-left text-[15px] text-fg-2">
          {["Roles matched to your plan and skills", "Applications prepared with you, never auto-submitted", "First access for waitlist members"].map((t) => (
            <li key={t} className="flex items-center gap-3">
              <Check className="size-4 text-brand" strokeWidth={2.6} /> {t}
            </li>
          ))}
        </ul>
        <MkButton href="/dashboard/job-board" variant="brand" size="lg" arrow className="mt-10">
          Join the waitlist
        </MkButton>
      </div>
    </section>
  );
}
