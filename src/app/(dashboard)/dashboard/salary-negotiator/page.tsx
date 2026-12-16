import { requireUser } from "@/lib/auth/guards";
import { PageHeader } from "@/components/layout/page-header";
import { SalaryTool } from "@/components/salary/salary-tool";

export default async function SalaryNegotiatorPage() {
  await requireUser();
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Salary Negotiator"
        description="A market range for your role and city, with every step of the working shown, and a six-line script to ask for more."
      />
      <SalaryTool mode="app" />
    </div>
  );
}
