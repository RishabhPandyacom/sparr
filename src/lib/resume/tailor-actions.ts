"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";
import { apiServer, apiServerSend } from "@/lib/api/server";
import type { JobDetail } from "@/lib/api/types";
import { normalizeContent } from "./schema";
import { tailorResume } from "./tailor";

export type TailorRequest = {
  applicationId: string;
  baseResumeId: string;
  reorderBullets: boolean;
  reorderSkills: boolean;
  setHeadline: boolean;
  addSkills: string[];
};

/**
 * Makes a tailored copy of a résumé for one job, links it to the job and
 * opens it in the studio. The base résumé is never modified.
 */
export async function createTailoredResume(req: TailorRequest): Promise<{ error: string }> {
  const user = await requireUser();
  const supabase = await createClient();

  const detail = await apiServer<JobDetail>(`/api/applications/${encodeURIComponent(req.applicationId)}`);
  if (!detail) return { error: "That job could not be loaded." };
  const job = detail.application;
  const jd = job.job_description?.trim() ?? "";
  if (jd.length < 60) return { error: "Add the job description first. Tailoring works from the posting." };

  const { data: base } = await supabase
    .from("resumes")
    .select("title, content, template_slug, doc_type")
    .eq("id", req.baseResumeId)
    .eq("user_id", user.id)
    .single();
  if (!base) return { error: "That résumé could not be found." };

  const docType = base.doc_type === "cv" ? "cv" : "resume";
  const result = tailorResume(normalizeContent(base.content, docType), jd, {
    reorderBullets: req.reorderBullets,
    reorderSkills: req.reorderSkills,
    headline: req.setHeadline ? job.role : null,
    addSkills: req.addSkills.slice(0, 20).map((s) => s.slice(0, 40)),
  });

  const { data: copy, error } = await supabase
    .from("resumes")
    .insert({
      user_id: user.id,
      title: `${job.role} · ${job.company}`.slice(0, 120),
      content: result.content as unknown as Json,
      template_slug: base.template_slug,
      doc_type: base.doc_type,
      target_role: job.role,
    })
    .select("id")
    .single();
  if (error || !copy) return { error: "Couldn't save the tailored copy. Please try again." };

  // Link it to the job; the API records the change in the job's history.
  await apiServerSend("PATCH", `/api/applications/${encodeURIComponent(job.id)}`, { resume_id: copy.id });

  revalidatePath("/dashboard/resumes");
  revalidatePath(`/dashboard/applications/${job.id}`);
  redirect(`/dashboard/resumes/${copy.id}/edit?job=${encodeURIComponent(job.id)}&tailored=1`);
}
