import type { Metadata } from "next";
import { headers } from "next/headers";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { apiServer } from "@/lib/api/server";
import type { Me, PublicProfileRow } from "@/lib/api/types";
import { slugify } from "@/lib/profile/slug";
import { PageHeader } from "@/components/layout/page-header";
import { ProfileEditor } from "@/components/profile/profile-editor";

export const metadata: Metadata = { title: "Public profile" };

export default async function ProfilePage() {
  const user = await requireUser();
  const supabase = await createClient();
  const [existing, me, { data: resumes }, h] = await Promise.all([
    apiServer<PublicProfileRow | null>("/api/public-profile"),
    apiServer<Me>("/api/me"),
    supabase.from("resumes").select("id, title, is_public, share_slug").eq("user_id", user.id).order("updated_at", { ascending: false }),
    headers(),
  ]);
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "sparr-mu.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");

  const initial: PublicProfileRow = existing ?? {
    slug: slugify(me?.full_name ?? ""),
    display_name: me?.full_name ?? "",
    headline: me?.headline ?? null,
    about: null,
    location: null,
    skills: [],
    links: [],
    resume_id: null,
    is_public: false,
    indexable: false,
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Public profile"
        description="An optional one-page introduction you can link from an email or a LinkedIn message. It is private until you publish it, and it shows only what you write here."
      />
      <ProfileEditor
        initial={initial}
        exists={!!existing}
        origin={`${proto}://${host}`}
        resumes={(resumes ?? []).map((r) => ({ id: r.id, title: r.title || "Untitled", shared: !!(r.is_public && r.share_slug) }))}
      />
    </div>
  );
}
