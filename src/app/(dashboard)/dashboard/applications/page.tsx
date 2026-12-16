import { apiServer } from "@/lib/api/server";
import type { Application, SavedView } from "@/lib/api/types";
import { PageHeader } from "@/components/layout/page-header";
import { JobsWorkspace } from "@/components/jobs/workspace";
import { ApiDown } from "@/components/plan/api-down";

export const metadata = { title: "Applications" };

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [apps, views] = await Promise.all([
    apiServer<Application[]>("/api/applications"),
    apiServer<SavedView[]>("/api/views"),
  ]);
  if (!apps) return <ApiDown />;

  // Everything but ?new=1 describes the view; the workspace parses and validates it.
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (k !== "new" && typeof v === "string") query.set(k, v);

  return (
    <div className="mx-auto max-w-[1280px]">
      <PageHeader
        eyebrow="Pipeline"
        title="Applications"
        description="Every role you're going for, with its rounds, tasks and notes. Switch between board, table and calendar, and save the views you use."
      />
      <JobsWorkspace
        initial={apps}
        initialViews={views ?? []}
        initialQuery={query.toString()}
        startOpen={params.new === "1"}
      />
    </div>
  );
}
