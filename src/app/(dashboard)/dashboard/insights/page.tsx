import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/guards";
import { apiServer } from "@/lib/api/server";
import type { InsightsData, Network } from "@/lib/api/types";
import { PageHeader } from "@/components/layout/page-header";
import { InsightsView } from "@/components/insights/insights-view";

export const metadata: Metadata = { title: "Insights" };

export default async function InsightsPage() {
  await requireUser();
  const [data, network] = await Promise.all([apiServer<InsightsData>("/api/insights"), apiServer<Network>("/api/contacts")]);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Insights"
        description="How your search is actually going: where applications stall, which channels get replies, and a short review of the week, written from your own board."
      />
      <InsightsView
        data={data ?? { applications: [], events: [], touches: [], practice: [], open_tasks: [] }}
        contacts={network?.contacts ?? []}
        touches={network?.touches ?? []}
      />
    </div>
  );
}
