import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  FileText,
  Mail,
  MessageSquareCode,
  Target,
} from "lucide-react";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { apiServer } from "@/lib/api/server";
import type { Agenda, Application, CareerPlan, CohortRow, InsightsData, Me, Network, ReminderPrefs } from "@/lib/api/types";
import {
  PIPELINE,
  followUps,
  pipelineCounts,
  relativeTime,
  setupSteps,
} from "@/lib/today/insights";
import { ScoreRing } from "@/components/plan/readiness-panel";
import { NewPlanButton } from "@/components/plan/new-plan-button";
import { Greeting, TodayDate } from "@/components/today/greeting";
import { UpNext } from "@/components/today/up-next";
import { KeepInTouch, ThisWeek } from "@/components/today/this-week";
import { OnboardingCard } from "@/components/onboarding/onboarding-card";
import { ReferralClaim } from "@/components/onboarding/referral-claim";
import { DigestRunner } from "@/components/reminders/digest-runner";
import { CohortSync } from "@/components/cohort/cohort-sync";
import { cn } from "@/lib/utils";

export const metadata = { title: "Today" };

const card = "min-w-0 rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgb(23_21_18/0.04)]";

export default async function TodayPage() {
  const user = await requireUser();
  const supabase = await createClient();

  const [
    { data: profile },
    { data: credits },
    { data: resumes },
    { data: letters },
    { data: interviews },
    plan,
    apps,
    agenda,
    network,
    insights,
    me,
    prefs,
    cohorts,
  ] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).single(),
    supabase
      .from("usage_credits")
      .select("interviews_used, interviews_limit")
      .eq("user_id", user.id)
      .order("period_start", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("resumes")
      .select("id, title, doc_type, last_score, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("cover_letters")
      .select("id, title, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("interview_sessions")
      .select("id, mode, status, topic, total_score, max_score, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    apiServer<CareerPlan | null>("/api/career-plans/latest"),
    apiServer<Application[]>("/api/applications"),
    apiServer<Agenda>("/api/agenda"),
    apiServer<Network>("/api/contacts"),
    apiServer<InsightsData>("/api/insights"),
    apiServer<Me>("/api/me"),
    apiServer<ReminderPrefs>("/api/reminders/prefs"),
    apiServer<CohortRow[]>("/api/cohorts"),
  ]);

  const now = new Date();
  const firstName = (profile?.full_name || "").split(" ")[0] || "there";
  const appList = apps ?? [];
  const counts = pipelineCounts(appList);
  const active = appList.length - counts.rejected;
  const nudges = followUps(appList, now).slice(0, 3);

  const steps = setupSteps({
    hasResume: !!resumes?.length,
    hasPlan: !!plan?.plan,
    hasApplication: appList.length > 0,
    hasInterview: !!interviews?.length,
    hasLetter: !!letters?.length,
  });
  const done = steps.filter((s) => s.done).length;

  const used = credits?.interviews_used ?? 0;
  const limit = credits?.interviews_limit ?? 3;
  const unlimited = limit === -1;
  const lastInterview = interviews?.find((i) => i.status === "completed");

  type Recent = { href: string; title: string; kind: string; at: string; score?: number | null; icon: typeof FileText };
  const recent: Recent[] = [
    ...(resumes ?? []).map((r) => ({
      href: `/dashboard/resumes/${r.id}/edit`,
      title: r.title || "Untitled",
      kind: r.doc_type === "cv" ? "CV" : "Résumé",
      at: r.updated_at,
      score: r.last_score,
      icon: FileText,
    })),
    ...(letters ?? []).map((l) => ({
      href: `/dashboard/cover-letters/${l.id}/edit`,
      title: l.title || "Untitled letter",
      kind: "Cover letter",
      at: l.updated_at,
      icon: Mail,
    })),
    ...(interviews ?? []).map((i) => ({
      href:
        i.status === "completed"
          ? `/dashboard/interviews/${i.id}/results`
          : `/dashboard/interviews/${i.id}/${i.mode}`,
      title: i.topic || `${i.mode} interview`,
      kind: `${modeLabel(i.mode)} interview · ${i.status === "completed" ? "completed" : "in progress"}`,
      at: i.created_at,
      score:
        i.status === "completed" && i.total_score != null && i.max_score
          ? Math.round((i.total_score / i.max_score) * 100)
          : null,
      icon: MessageSquareCode,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-[1120px]">
      <header className="mb-8">
        <TodayDate />
        <Greeting name={firstName} />
        <p className="mt-2 text-[15px] text-fg-2">
          {active > 0
            ? `${active} active ${active === 1 ? "application" : "applications"}${nudges.length ? `, ${nudges.length} worth a follow-up` : ""}.`
            : "Here is where your search stands."}
        </p>
      </header>

      {prefs && <DigestRunner enabled={prefs.daily_digest} prefs={prefs} />}
      <CohortSync active={!!cohorts?.some((c) => c.share_progress)} />
      <ReferralClaim code={(user.user_metadata?.referral_code as string | undefined) ?? null} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {me && !me.onboarded_at && <OnboardingCard className="lg:col-span-3" />}
        {agenda && (appList.length > 0 || agenda.tasks.length > 0) && <UpNext agenda={agenda} className="lg:col-span-3" />}

        {network && (appList.length > 0 || network.contacts.length > 0) && (
          <>
            <KeepInTouch network={network} className="lg:col-span-2" />
            {insights && appList.length > 0 ? (
              <ThisWeek data={insights} network={network} />
            ) : (
              <div className="hidden lg:block" />
            )}
          </>
        )}

        {/* Career plan */}
        <section aria-labelledby="plan-h" className={cn(card, "p-6 lg:col-span-2")}>
          <SectionTitle id="plan-h" icon={Target} title="Career plan" href={plan ? `/dashboard/career-plan/${plan.id}/summary` : "/dashboard/career-plan"} link={plan?.plan ? "Open plan" : undefined} />
          {plan?.plan && plan.readiness_score != null ? (
            <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-start">
              <ScoreRing score={plan.readiness_score} size={112} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-fg-3">
                  {plan.title} · {plan.plan.band}
                </p>
                <h2 className="mt-1 text-balance text-[19px] font-semibold leading-snug tracking-[-0.015em]">
                  {plan.plan.headline}
                </h2>
                <ol className="mt-4 divide-y divide-line rounded-xl border border-line">
                  {plan.plan.steps.slice(0, 3).map((s) => (
                    <li key={s.id}>
                      <Link href={s.href} className="flex items-center gap-3 px-3.5 py-2.5 text-sm transition-colors hover:bg-paper">
                        <span
                          className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            s.priority === "high" ? "bg-brand" : s.priority === "medium" ? "bg-[#e09a1a]" : "bg-line-2",
                          )}
                          aria-label={`${s.priority} priority`}
                        />
                        <span className="min-w-0 flex-1 truncate text-fg">{s.title}</span>
                        <span className="flex shrink-0 items-center gap-1 text-xs text-fg-3">
                          <Clock className="size-3" aria-hidden /> {s.est_minutes} min
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex size-[112px] shrink-0 items-center justify-center rounded-full border-[8px] border-dashed border-paper-2 text-fg-3">
                <Target className="size-8" aria-hidden />
              </div>
              <div>
                <h2 className="text-[19px] font-semibold leading-snug tracking-[-0.015em]">
                  Find out how ready you are, in about five minutes.
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-fg-2">
                  Your résumé, a target role and a salary goal become a readiness score, a market
                  range and a negotiation script, each with the working shown.
                </p>
                <div className="mt-4">
                  <NewPlanButton />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Setup checklist, or the practice summary once set up */}
        {done < steps.length ? (
          <section aria-labelledby="setup-h" className={cn(card, "p-6")}>
            <div className="flex items-baseline justify-between">
              <h2 id="setup-h" className="text-[15px] font-semibold">Get set up</h2>
              <span className="text-[13px] text-fg-3">{done} of {steps.length}</span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-2" aria-hidden>
              <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${(done / steps.length) * 100}%` }} />
            </div>
            <ul className="mt-4 space-y-1">
              {steps.map((s) => (
                <li key={s.id}>
                  <Link
                    href={s.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-paper",
                      s.done ? "text-fg-3" : "text-fg",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-full border",
                        s.done ? "border-brand bg-brand text-white" : "border-line-2 bg-white",
                      )}
                    >
                      {s.done && <Check className="size-3" strokeWidth={3} aria-hidden />}
                    </span>
                    <span className={cn("flex-1", s.done && "line-through decoration-line-2")}>{s.title}</span>
                    <span className="sr-only">{s.done ? "(done)" : "(to do)"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <PracticeCard used={used} limit={limit} unlimited={unlimited} last={lastInterview} />
        )}

        {/* Pipeline */}
        <section aria-labelledby="pipe-h" className={cn(card, "p-6 lg:col-span-2")}>
          <SectionTitle id="pipe-h" icon={ArrowUpRight} title="Pipeline" href="/dashboard/applications" link="All jobs" />
          {appList.length === 0 ? (
            <EmptyLine href="/dashboard/applications?new=1" cta="Log your first application">
              Track every role from wishlist to offer, and Sparr will tell you when one has gone quiet.
            </EmptyLine>
          ) : (
            <>
              <div className="mt-5 flex h-2.5 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={PIPELINE.map((p) => `${counts[p.status]} ${p.label.toLowerCase()}`).join(", ")}>
                {PIPELINE.filter((p) => counts[p.status] > 0).map((p) => (
                  <div key={p.status} className={p.tone} style={{ flexGrow: counts[p.status] }} />
                ))}
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-y-3 sm:grid-cols-5">
                {PIPELINE.map((p) => (
                  <div key={p.status}>
                    <dt className="flex items-center gap-1.5 text-xs text-fg-3">
                      <span className={cn("size-2 rounded-full", p.tone)} aria-hidden /> {p.label}
                    </dt>
                    <dd className="mt-0.5 text-xl font-semibold tabular-nums tracking-[-0.02em]">{counts[p.status]}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-5 border-t border-line pt-4">
                <h3 className="text-[13px] font-medium text-fg-2">Worth a follow-up</h3>
                {nudges.length === 0 ? (
                  <p className="mt-2 text-sm text-fg-3">
                    Nothing has sat in Applied for a week or more. Nice.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1">
                    {nudges.map(({ app, days }) => (
                      <li key={app.id}>
                        <Link href={`/dashboard/applications/${app.id}`} className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-paper">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-paper-2 text-xs font-semibold text-fg-2">
                          {app.company.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="min-w-0 flex-1 truncate">
                          <span className="font-medium">{app.company}</span>
                          <span className="text-fg-3"> · {app.role}</span>
                        </span>
                        <span className="shrink-0 text-xs text-fg-3">applied {days} days ago</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </section>

        {done < steps.length ? (
          <PracticeCard used={used} limit={limit} unlimited={unlimited} last={lastInterview} />
        ) : (
          <QuickStart />
        )}

        {/* Recent work */}
        <section aria-labelledby="recent-h" className={cn(card, "p-6 lg:col-span-3")}>
          <SectionTitle id="recent-h" icon={Clock} title="Pick up where you left off" />
          {recent.length === 0 ? (
            <EmptyLine href="/dashboard/resumes/new" cta="Start a résumé">
              Résumés, cover letters and interviews you work on show up here.
            </EmptyLine>
          ) : (
            <ul className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
              {recent.map((r) => (
                <li key={r.href} className="min-w-0 border-b border-line last:border-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-0">
                  <Link href={r.href} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-paper">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-paper">
                      <r.icon className="size-4 text-fg-2" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{r.title}</span>
                      <span className="block truncate text-xs text-fg-3">
                        {r.kind} · {relativeTime(r.at, now)}
                      </span>
                    </span>
                    {r.score != null && (
                      <span className="shrink-0 rounded-full bg-paper-2 px-2 py-0.5 text-xs font-medium tabular-nums text-fg-2">
                        {r.score}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function modeLabel(mode: string) {
  return mode === "mcq" ? "Multiple-choice" : mode === "coding" ? "Coding" : "Chat";
}

function SectionTitle({
  id,
  icon: Icon,
  title,
  href,
  link,
}: {
  id: string;
  icon: typeof FileText;
  title: string;
  href?: string;
  link?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="flex items-center gap-2 text-[15px] font-semibold">
        <Icon className="size-4 text-fg-3" aria-hidden /> {title}
      </h2>
      {href && link && (
        <Link href={href} className="group flex items-center gap-1 text-[13px] font-medium text-fg-2 hover:text-fg">
          {link}
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}

function EmptyLine({ href, cta, children }: { href: string; cta: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 flex flex-col items-start gap-3 rounded-xl border border-dashed border-line-2 bg-paper/60 p-5 sm:flex-row sm:items-center">
      <p className="flex-1 text-sm text-fg-2">{children}</p>
      <Link href={href} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-fg px-4 text-sm font-medium text-white hover:bg-black">
        {cta} <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}

function PracticeCard({
  used,
  limit,
  unlimited,
  last,
}: {
  used: number;
  limit: number;
  unlimited: boolean;
  last?: { id: string; mode: string; total_score: number | null; max_score: number | null } | null;
}) {
  const pct = unlimited || limit <= 0 ? 0 : Math.min(100, (used / limit) * 100);
  const lastPct = last?.total_score != null && last.max_score ? Math.round((last.total_score / last.max_score) * 100) : null;
  return (
    <section aria-labelledby="practice-h" className={cn(card, "flex flex-col p-6")}>
      <SectionTitle id="practice-h" icon={MessageSquareCode} title="Practice" href="/dashboard/interviews" link="All" />
      <div className="mt-5 text-[28px] font-semibold tabular-nums tracking-[-0.03em]">
        {unlimited ? "Unlimited" : `${Math.max(0, limit - used)} left`}
      </div>
      <p className="text-sm text-fg-3">
        {unlimited ? "Mock interviews on your plan" : `${used} of ${limit} mock interviews used this month`}
      </p>
      {!unlimited && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-2" aria-hidden>
          <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
        </div>
      )}
      {lastPct != null && last && (
        <Link href={`/dashboard/interviews/${last.id}/results`} className="mt-4 flex items-center justify-between rounded-xl bg-paper px-3.5 py-2.5 text-sm hover:bg-paper-2">
          <span className="text-fg-2">Last result · {modeLabel(last.mode)}</span>
          <span className="font-semibold tabular-nums">{lastPct}%</span>
        </Link>
      )}
      <Link
        href="/dashboard/interviews/new"
        className="mt-5 inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-line-2 bg-white px-4 text-sm font-medium shadow-[0_1px_2px_rgb(23_21_18/0.04)] hover:bg-paper"
      >
        Start a practice round
      </Link>
    </section>
  );
}

function QuickStart() {
  const items = [
    { href: "/dashboard/resumes/generate", title: "Draft a résumé for a new role", icon: FileText },
    { href: "/dashboard/cover-letters/new", title: "Write a cover letter", icon: Mail },
    { href: "/dashboard/salary-negotiator", title: "Check a salary range", icon: Target },
  ];
  return (
    <section aria-labelledby="quick-h" className={cn(card, "p-6")}>
      <h2 id="quick-h" className="text-[15px] font-semibold">Quick start</h2>
      <ul className="mt-3 space-y-1">
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm hover:bg-paper">
              <i.icon className="size-4 text-fg-3" aria-hidden /> <span className="flex-1">{i.title}</span>
              <ArrowRight className="size-3.5 text-fg-3" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
