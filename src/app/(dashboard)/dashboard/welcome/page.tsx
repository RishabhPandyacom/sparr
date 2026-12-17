import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/guards";
import { apiServer } from "@/lib/api/server";
import type { Me } from "@/lib/api/types";
import { WelcomeForm } from "@/components/onboarding/welcome-form";

export const metadata: Metadata = { title: "Welcome" };

export default async function WelcomePage() {
  await requireUser();
  const me = await apiServer<Me>("/api/me");
  return (
    <div className="mx-auto max-w-2xl pt-2 sm:pt-8">
      <p className="text-[13px] font-medium text-brand-2">Welcome to Sparr</p>
      <h1 className="mt-1.5 text-balance text-[30px] font-semibold leading-[1.15] tracking-[-0.03em] sm:text-[36px]">
        Two minutes to set up, then it works around your search.
      </h1>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-fg-2">
        Everything here is optional and editable later. What you tell us only shapes what Sparr shows first.
      </p>
      <div className="mt-8 rounded-2xl border border-line bg-white p-6 shadow-[0_1px_2px_rgb(23_21_18/0.04)] sm:p-8">
        <WelcomeForm initialName={me?.full_name ?? ""} initialRole={me?.target_role ?? ""} />
      </div>
    </div>
  );
}
