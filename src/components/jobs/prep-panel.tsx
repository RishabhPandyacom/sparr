import Link from "next/link";
import { AudioLines, BookOpen, ChevronDown, GraduationCap, MessageCircleQuestion } from "lucide-react";
import type { PrepPack } from "@/lib/interview/prep";
import { Panel } from "./kit";

const linkCls =
  "inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-line-2 bg-white px-2.5 text-[12px] font-medium text-fg outline-none hover:bg-paper focus-visible:ring-4 focus-visible:ring-brand/20 [&_svg]:size-3";

/**
 * Interview prep for one job: the competencies its posting signals, a likely
 * question for each with the person's best matching story, role and tool
 * questions, and good questions to ask. Built by src/lib/interview/prep.ts.
 */
export function PrepPanel({ jobId, prep, hasPosting }: { jobId: string; prep: PrepPack; hasPosting: boolean }) {
  const practise = (qid: string) => `/dashboard/practice?job=${jobId}&q=${encodeURIComponent(qid)}`;
  const technical = [...prep.toolQuestions, ...prep.roleQuestions];

  return (
    <Panel
      title="Interview prep"
      icon={GraduationCap}
      id="prep"
      action={
        <Link href={`/dashboard/practice?job=${jobId}`} className={linkCls}>
          <AudioLines aria-hidden /> Practise these
        </Link>
      }
    >
      <p className="text-[13px] text-fg-2">
        {hasPosting
          ? "Questions this posting points to, matched with your stories."
          : "Common questions for this kind of role. Paste the job description above to match them to the posting."}
      </p>

      <ol className="mt-4 grid grid-cols-1 gap-2.5">
        {prep.items.map((item) => (
          <li key={item.competency} className="rounded-xl border border-line px-4 py-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
              <span className="font-semibold text-fg">{item.label}</span>
              {item.why.length > 0 && <span className="text-fg-3">· the posting mentions {item.why.map((w) => `“${w}”`).join(", ")}</span>}
            </div>
            <p className="mt-1 text-[14px] leading-snug">{item.question.text}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {item.competency === "motivation" ? (
                <span className="text-[12px] text-fg-3">Say why this company and this role, in your own words.</span>
              ) : item.story ? (
                <Link href={`/dashboard/stories?id=${item.story.id}`} className="inline-flex min-w-0 items-center gap-1 text-[12.5px] text-fg-2 hover:text-fg">
                  <BookOpen className="size-3 shrink-0" aria-hidden />
                  <span className="truncate">Use: {item.story.title}</span>
                </Link>
              ) : (
                <Link href="/dashboard/stories?new=1" className="rounded-full bg-butter px-2 py-0.5 text-[12px] text-fg hover:underline">
                  No story yet: write one
                </Link>
              )}
              <Link href={practise(item.question.id)} className={`${linkCls} ml-auto`} aria-label={`Practise: ${item.question.text}`}>
                <AudioLines aria-hidden /> Practise
              </Link>
            </div>
          </li>
        ))}
      </ol>

      {technical.length > 0 && (
        <details className="group mt-4">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[13px] font-semibold [&::-webkit-details-marker]:hidden">
            {prep.family.label} questions
            <span className="font-normal text-fg-3">· {technical.length}</span>
            <ChevronDown className="size-3.5 text-fg-3 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <ul className="mt-2 grid grid-cols-1 gap-1.5">
            {technical.map((q) => (
              <li key={q.id} className="flex items-start gap-3 rounded-lg px-1 py-1.5 text-[13.5px]">
                <span className="min-w-0 flex-1 leading-snug">{q.text}</span>
                <Link href={practise(q.id)} className={linkCls} aria-label={`Practise: ${q.text}`}>
                  <AudioLines aria-hidden /> Practise
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}

      <details className="group mt-3">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[13px] font-semibold [&::-webkit-details-marker]:hidden">
          <MessageCircleQuestion className="size-3.5 text-fg-3" aria-hidden /> Questions to ask them
          <ChevronDown className="size-3.5 text-fg-3 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <ul className="mt-2 grid gap-1.5 text-[13.5px] text-fg-2">
          {prep.askThem.map((q) => (
            <li key={q} className="flex gap-2">
              <span aria-hidden className="text-fg-3">·</span>
              {q}
            </li>
          ))}
        </ul>
      </details>

      {prep.gaps.length > 0 && (
        <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-[12.5px] text-fg-2">
          No story yet for {prep.gaps.map((g) => g.label.toLowerCase()).join(", ")}.{" "}
          <Link href="/dashboard/stories" className="font-medium text-fg underline-offset-2 hover:underline">Open the story bank</Link>
        </p>
      )}
    </Panel>
  );
}
