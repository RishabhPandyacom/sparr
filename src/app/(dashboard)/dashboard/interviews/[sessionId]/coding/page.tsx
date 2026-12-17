import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { problemFromPrompt, type Language } from "@/lib/coding/problems";
import { AntiCheatBoundary } from "@/components/interview/anti-cheat-boundary";
import { CodingRoom } from "@/components/interview/coding-room";

export default async function CodingInterviewPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const user = await requireUser();
  const supabase = await createClient();

  const { data: session } = await supabase
    .from("interview_sessions")
    .select("id, status")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .single();
  if (!session) notFound();
  if (session.status === "completed") {
    redirect(`/dashboard/interviews/${sessionId}/results`);
  }

  const { data: question } = await supabase
    .from("interview_questions")
    .select("id, prompt, starter_code, language")
    .eq("session_id", sessionId)
    .order("sequence_number")
    .limit(1)
    .single();
  if (!question) notFound();
  const problem = problemFromPrompt(question.prompt, question.starter_code);

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-[28px] font-semibold tracking-[-0.03em]">Coding round</h1>
      <p className="mt-1 mb-6 max-w-2xl text-[14.5px] text-fg-2">
        Write a function in JavaScript or Python. Run the examples as often as you like; submitting runs every test, including hidden edge cases.
        Your code runs in this browser and is never executed on our servers.
      </p>
      {problem ? (
        <AntiCheatBoundary>
          <CodingRoom
            sessionId={sessionId}
            questionId={question.id}
            problem={problem}
            initialLanguage={question.language === "python" ? ("python" as Language) : "javascript"}
          />
        </AntiCheatBoundary>
      ) : (
        <p className="rounded-2xl border border-dashed border-line-2 bg-white/60 px-6 py-10 text-center text-[14px] text-fg-2">
          This session was created before coding rounds had tests, so it can&apos;t be run.{" "}
          <Link href="/dashboard/interviews/new" className="font-medium text-brand hover:underline">Start a new coding round</Link>.
        </p>
      )}
    </div>
  );
}
