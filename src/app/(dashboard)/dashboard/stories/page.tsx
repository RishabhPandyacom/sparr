import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/guards";
import { apiServer } from "@/lib/api/server";
import type { Application, StoryRow } from "@/lib/api/types";
import { createClient } from "@/lib/supabase/server";
import { normalizeContent } from "@/lib/resume/schema";
import { draftsFromResume } from "@/lib/interview/stories";
import { PageHeader } from "@/components/layout/page-header";
import { StoryBank } from "@/components/stories/story-bank";

export const metadata: Metadata = { title: "Story bank" };

export default async function StoriesPage({ searchParams }: { searchParams: Promise<{ id?: string; new?: string }> }) {
  const user = await requireUser();
  const { id, new: fresh } = await searchParams;
  const supabase = await createClient();
  const [stories, apps, { data: resumes }] = await Promise.all([
    apiServer<StoryRow[]>("/api/stories"),
    apiServer<Application[]>("/api/applications"),
    supabase
      .from("resumes")
      .select("id, title, is_primary, content, doc_type")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
  ]);
  const list = stories ?? [];
  const source = resumes?.find((r) => r.is_primary) ?? resumes?.[0] ?? null;
  const drafts = source ? draftsFromResume(normalizeContent(source.content, source.doc_type === "cv" ? "cv" : "resume"), list) : [];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Story bank"
        description="Your best examples, written once in STAR form (situation, task, action, result) and ready for any behavioural question. Tag each story with what it shows, and prep will match it to the questions a job is likely to ask."
      />
      <StoryBank
        initial={list}
        jobs={(apps ?? []).map((a) => ({ id: a.id, label: `${a.role} · ${a.company}` }))}
        drafts={drafts}
        draftSource={source?.title ?? null}
        initialId={id ?? null}
        startNew={fresh === "1"}
      />
    </div>
  );
}
