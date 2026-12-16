import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth/guards";
import { apiServer } from "@/lib/api/server";
import type { JobDetail } from "@/lib/api/types";
import { createClient } from "@/lib/supabase/server";
import { generateCoverLetter } from "@/lib/cover-letter/actions";
import { PageHeader } from "@/components/layout/page-header";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default async function NewCoverLetterPage({
  searchParams,
}: {
  searchParams: Promise<{ job?: string }>;
}) {
  const user = await requireUser();
  const { job: jobId } = await searchParams;
  // Started from a job page: pre-fill from that job and link the letter back to it.
  const job = jobId ? (await apiServer<JobDetail>(`/api/applications/${encodeURIComponent(jobId)}`))?.application : null;
  const supabase = await createClient();
  const { data: resumes } = await supabase
    .from("resumes")
    .select("id, title")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href={job ? `/dashboard/applications/${job.id}` : "/dashboard/cover-letters"}
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back
      </Link>
      <PageHeader
        title="New cover letter"
        description="Pick a résumé and paste the posting. The draft quotes your strongest matching lines and leaves a [prompt] wherever only you know the answer."
      />

      <form action={generateCoverLetter} className="grid gap-5">
        {job && <input type="hidden" name="applicationId" value={job.id} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="companyName">Company</Label>
            <Input id="companyName" name="companyName" placeholder="Acme Inc." defaultValue={job?.company ?? ""} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="role">Role</Label>
            <Input id="role" name="role" placeholder="Frontend Engineer" defaultValue={job?.role ?? ""} />
          </div>
        </div>

        {resumes && resumes.length > 0 && (
          <div className="grid gap-2">
            <Label htmlFor="resumeId">Résumé to draw from</Label>
            <select
              id="resumeId"
              name="resumeId"
              className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:border-ring"
              defaultValue={job?.resume_id ?? ""}
            >
              <option value="">None: I&apos;ll add my own examples</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid gap-2">
          <Label htmlFor="jobDescription">Job description</Label>
          <Textarea
            id="jobDescription"
            name="jobDescription"
            required
            rows={10}
            placeholder="Paste the full job description here…"
            defaultValue={job?.job_description ?? ""}
          />
        </div>

        <SubmitButton inline className="w-full sm:w-auto">
          <Sparkles className="size-4" />
          Draft cover letter
        </SubmitButton>
      </form>
    </div>
  );
}
