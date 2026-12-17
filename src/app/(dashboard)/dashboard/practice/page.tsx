import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/guards";
import { apiServer } from "@/lib/api/server";
import type { Application, PracticeAttempt, StoryRow } from "@/lib/api/types";
import { BEHAVIOURAL, COMPETENCIES, getQuestion, type CompetencyId, type Question } from "@/lib/interview/bank";
import { buildPrepPack } from "@/lib/interview/prep";
import { nextQuestion, questionsFor } from "@/lib/interview/practice";
import { ROLE_FAMILIES, matchRoleFamily } from "@/lib/resume/roleLibrary";
import { PageHeader } from "@/components/layout/page-header";
import { PracticeRoom, type JobQuestions, type Source } from "@/components/practice/practice-room";

export const metadata: Metadata = { title: "Practice room" };

type Search = { q?: string; story?: string; job?: string; competency?: string; role?: string };

export default async function PracticePage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireUser();
  const sp = await searchParams;
  const [stories, attempts, apps] = await Promise.all([
    apiServer<StoryRow[]>("/api/stories"),
    apiServer<PracticeAttempt[]>("/api/practice-attempts"),
    apiServer<Application[]>("/api/applications"),
  ]);
  const storyList = stories ?? [];
  const attemptList = attempts ?? [];

  // Question sets for each job: the likely questions from its posting.
  const jobs: JobQuestions[] = (apps ?? [])
    .filter((a) => a.status !== "rejected")
    .slice(0, 40)
    .map((a) => {
      const pack = buildPrepPack({ jobId: a.id, role: a.role, jobDescription: a.job_description ?? "", stories: storyList });
      const questions: Question[] = [...pack.items.map((i) => i.question), ...pack.toolQuestions, ...pack.roleQuestions];
      return { id: a.id, label: `${a.role} · ${a.company}`, family: pack.family.id, questions };
    });

  // Where to start, from the link that brought the person here.
  const story = sp.story ? storyList.find((s) => s.id === sp.story) ?? null : null;
  const job = sp.job ? jobs.find((j) => j.id === sp.job) ?? null : null;
  const isCompetency = (v?: string): v is CompetencyId => !!v && COMPETENCIES.some((c) => c.id === v);
  let source: Source;
  if (job) source = { kind: "job", id: job.id };
  else if (story?.competencies[0]) source = { kind: "competency", id: story.competencies[0] };
  else if (isCompetency(sp.competency)) source = { kind: "competency", id: sp.competency };
  else if (sp.role && ROLE_FAMILIES.some((f) => f.id === sp.role)) source = { kind: "role", family: sp.role };
  else source = { kind: "competency", id: "teamwork" };

  const pool =
    source.kind === "job" ? job!.questions : source.kind === "role" ? questionsFor({ kind: "role", family: source.family }) : questionsFor({ kind: "competency", id: source.id });
  const requested = sp.q ? (pool.find((q) => q.id === sp.q) ?? getQuestion(sp.q) ?? null) : null;
  const seed = new Date().toISOString().slice(0, 10);
  const first = requested ?? nextQuestion(pool, attemptList, seed) ?? BEHAVIOURAL[0];

  const primaryRole = (apps ?? [])[0]?.role;
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Practice room"
        description="Answer one question at a time, typed or out loud. Each answer is scored against a published checklist, and you get the follow-up an interviewer would most likely ask next. Recordings stay in your browser."
      />
      <PracticeRoom
        stories={storyList}
        attempts={attemptList}
        jobs={jobs}
        families={ROLE_FAMILIES.map((f) => ({ id: f.id, label: f.label }))}
        defaultFamily={primaryRole ? matchRoleFamily(primaryRole).id : ROLE_FAMILIES[0].id}
        initialSource={source}
        initialQuestion={first}
        initialStoryId={story?.id ?? null}
      />
    </div>
  );
}
