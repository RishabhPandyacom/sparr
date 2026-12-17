import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/guards";
import { apiServer } from "@/lib/api/server";
import type { Application, Network } from "@/lib/api/types";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { NetworkBoard } from "@/components/network/network-board";

export const metadata: Metadata = { title: "Network" };

export default async function NetworkPage({ searchParams }: { searchParams: Promise<{ id?: string; new?: string }> }) {
  const user = await requireUser();
  const { id, new: fresh } = await searchParams;
  const supabase = await createClient();
  const [network, apps, { data: profile }] = await Promise.all([
    apiServer<Network>("/api/contacts"),
    apiServer<Application[]>("/api/applications"),
    supabase.from("profiles").select("full_name").eq("id", user.id).single(),
  ]);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Network"
        description="The people in your search, what you last said to each other, and when to get back in touch. Most roles are filled with someone's help: keep those conversations going."
      />
      <NetworkBoard
        initial={network ?? { contacts: [], touches: [], links: [] }}
        jobs={(apps ?? []).map((a) => ({ id: a.id, company: a.company, role: a.role }))}
        myName={profile?.full_name ?? null}
        initialId={id ?? null}
        startNew={fresh === "1"}
      />
    </div>
  );
}
