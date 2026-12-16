import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { normalizeContent, type DocType } from "@/lib/resume/schema";
import { getTemplateDef } from "@/lib/resume/design";
import { ResumeStudio } from "@/components/resume/studio/studio";
import { apiServer } from "@/lib/api/server";
import type { JobDetail } from "@/lib/api/types";

export default async function EditResumePage({
  params,
  searchParams,
}: {
  params: Promise<{ resumeId: string }>;
  searchParams: Promise<{ job?: string; tailored?: string }>;
}) {
  const { resumeId } = await params;
  const { job: jobId, tailored } = await searchParams;
  const user = await requireUser();
  const supabase = await createClient();

  const { data: resume } = await supabase
    .from("resumes")
    .select("id, title, content, template_slug, doc_type, share_slug, is_public")
    .eq("id", resumeId)
    .eq("user_id", user.id)
    .single();

  if (!resume) notFound();

  // Opened from a job: bring its posting along so the Tailor tab is ready.
  const detail = jobId ? await apiServer<JobDetail>(`/api/applications/${encodeURIComponent(jobId)}`) : null;
  const job = detail
    ? {
        id: detail.application.id,
        company: detail.application.company,
        role: detail.application.role,
        jobDescription: detail.application.job_description ?? "",
        tailored: tailored === "1",
      }
    : null;

  const content = normalizeContent(resume.content, resume.doc_type as DocType);
  // A document created before its theme existed still gets the template's look.
  if (!("layout" in content.theme)) {
    content.theme = { ...getTemplateDef(resume.template_slug).theme };
  }

  return (
    // The shell drops its padding and sidebar on this route (see AppFrame), so
    // the studio owns the whole viewport below the 3.5rem topbar.
    <div className="h-[calc(100svh-3.5rem)]">
      <ResumeStudio
        resumeId={resume.id}
        initialContent={content}
        initialTitle={resume.title}
        templateSlug={resume.template_slug}
        shareSlug={resume.share_slug}
        isPublic={resume.is_public}
        job={job}
      />
    </div>
  );
}
