import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/guards";
import { apiServer } from "@/lib/api/server";
import type { Application, Offer } from "@/lib/api/types";
import { PageHeader } from "@/components/layout/page-header";
import { OffersBoard } from "@/components/offers/offers-board";

export const metadata: Metadata = { title: "Offers" };

export default async function OffersPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireUser();
  const { edit } = await searchParams;
  const [offers, apps] = await Promise.all([apiServer<Offer[]>("/api/offers"), apiServer<Application[]>("/api/applications")]);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Offers"
        description="Every offer side by side: what each is worth per year and in the first year, and how it scores on the things you care about. You set the weights; nothing is assumed."
      />
      <OffersBoard
        initial={offers ?? []}
        jobs={(apps ?? []).filter((a) => a.status !== "rejected").map((a) => ({ id: a.id, company: a.company, role: a.role, status: a.status }))}
        editId={edit ?? null}
      />
    </div>
  );
}
