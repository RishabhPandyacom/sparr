import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/guards";
import { apiServer } from "@/lib/api/server";
import type { CohortRow, MySnapshot } from "@/lib/api/types";
import { PageHeader } from "@/components/layout/page-header";
import { CohortHub } from "@/components/cohort/cohort-hub";

export const metadata: Metadata = { title: "Cohort" };

export default async function CohortPage() {
  await requireUser();
  const cohorts = (await apiServer<CohortRow[]>("/api/cohorts")) ?? [];
  const entries = await Promise.all(
    cohorts.map(async (cohort) => ({
      cohort,
      snapshot: cohort.share_progress ? await apiServer<MySnapshot | null>(`/api/cohorts/${cohort.id}/my-snapshot`) : null,
    })),
  );
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Cohort"
        description="Join your course or careers team. Sharing is your choice, per cohort, and you can see exactly what an admin sees."
      />
      <CohortHub initial={entries} />
    </div>
  );
}
