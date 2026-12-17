import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { apiServer } from "@/lib/api/server";
import type { CohortReport } from "@/lib/api/types";
import { PageHeader } from "@/components/layout/page-header";
import { CohortReportView } from "@/components/cohort/cohort-report";

export const metadata: Metadata = { title: "Placement report" };

export default async function CohortReportPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const report = await apiServer<CohortReport>(`/api/cohorts/${encodeURIComponent(id)}/report`);
  if (!report) notFound();
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={report.cohort.name}
        description={report.cohort.school ? `${report.cohort.school} · placement report` : "Placement report"}
      />
      <CohortReportView report={report} />
    </div>
  );
}
