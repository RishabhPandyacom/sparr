import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { apiServer } from "@/lib/api/server";
import type { JobDetail, Network, Offer, StoryRow } from "@/lib/api/types";
import { buildPrepPack } from "@/lib/interview/prep";
import { normalizeContent } from "@/lib/resume/schema";
import { matchKeywords } from "@/lib/resume/keywords";
import { JobPage, type DocOption, type Fit } from "@/components/jobs/job-page";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await apiServer<JobDetail>(`/api/applications/${encodeURIComponent(id)}`);
  return { title: detail ? `${detail.application.role} · ${detail.application.company}` : "Application" };
}

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const supabase = await createClient();

  const [detail, stories, network, offers, { data: profile }, { data: resumes }, { data: letters }] = await Promise.all([
    apiServer<JobDetail>(`/api/applications/${encodeURIComponent(id)}`),
    apiServer<StoryRow[]>("/api/stories"),
    apiServer<Network>("/api/contacts"),
    apiServer<Offer[]>("/api/offers"),
    supabase.from("profiles").select("full_name").eq("id", user.id).single(),
    supabase
      .from("resumes")
      .select("id, title, is_primary, content, doc_type, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("cover_letters")
      .select("id, title, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
  ]);
  if (!detail) notFound();

  const app = detail.application;
  // Fit is measured against the linked résumé, else the primary, else the newest.
  const fitResume =
    resumes?.find((r) => r.id === app.resume_id) ?? resumes?.find((r) => r.is_primary) ?? resumes?.[0] ?? null;
  let fit: Fit | null = null;
  if (fitResume && app.job_description && app.job_description.trim().length > 60) {
    // The employer's own name and the job's location are not skills: drop them before matching.
    const own = [app.company, ...(app.location ?? "").split(/[,·|/]/)]
      .map((w) => w.trim())
      .filter((w) => w.length > 2)
      .map((w) => new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"));
    const jd = own.reduce((t, re) => t.replace(re, " "), app.job_description);
    const m = matchKeywords(jd, normalizeContent(fitResume.content, fitResume.doc_type === "cv" ? "cv" : "resume"));
    fit = {
      resumeId: fitResume.id,
      resumeTitle: fitResume.title,
      linked: fitResume.id === app.resume_id,
      coverage: m.coverage,
      matched: m.matched.slice(0, 14).map((k) => k.term),
      missing: m.missing.slice(0, 14).map((k) => k.term),
    };
  }

  const resumeOptions: DocOption[] = (resumes ?? []).map((r) => ({ id: r.id, title: r.title, primary: r.is_primary }));
  const letterOptions: DocOption[] = (letters ?? []).map((l) => ({ id: l.id, title: l.title }));

  const prep = buildPrepPack({ jobId: app.id, role: app.role, jobDescription: app.job_description ?? "", stories: stories ?? [] });

  return (
    <JobPage
      detail={detail}
      resumes={resumeOptions}
      letters={letterOptions}
      fit={fit}
      prep={prep}
      network={network ?? { contacts: [], touches: [], links: [] }}
      offer={(offers ?? []).find((o) => o.application_id === app.id) ?? null}
      myName={profile?.full_name ?? null}
    />
  );
}
