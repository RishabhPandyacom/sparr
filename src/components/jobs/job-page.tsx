"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, ExternalLink, FileText, Mail, MoreHorizontal, PenLine, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api/client";
import type { AppStatus, Application, JobDetail, JobTask } from "@/lib/api/types";
import { formatSalary, PRIORITIES, STATUSES, statusDot, workModeLabel } from "@/lib/jobs/model";
import { formatDay, relativeDays, todayYmd, useHydrated } from "@/lib/jobs/dates";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DetailsCard } from "./details-card";
import { DescriptionPanel } from "./description";
import { RoundsPanel } from "./rounds";
import { TaskList } from "./tasks";
import { Timeline } from "./timeline";
import { Panel } from "./kit";
import { PrepPanel } from "./prep-panel";
import { PeoplePanel } from "@/components/network/job-people";
import { OfferCard } from "@/components/offers/offer-card";
import type { Network, Offer } from "@/lib/api/types";
import type { PrepPack } from "@/lib/interview/prep";

export type DocOption = { id: string; title: string; primary?: boolean };

export type Fit = {
  resumeId: string;
  resumeTitle: string;
  /** True when this résumé is linked to the job, false when it is the fallback. */
  linked: boolean;
  /** 0–100, weighted by how often and where each term appears in the posting. */
  coverage: number;
  matched: string[];
  missing: string[];
};

/** Fields whose change alters something the server computed (fit). */
const SERVER_DERIVED: (keyof Application)[] = ["job_description", "resume_id"];

export function JobPage({
  detail,
  resumes,
  letters,
  fit,
  prep,
  network,
  offer,
  myName,
}: {
  detail: JobDetail;
  resumes: DocOption[];
  letters: DocOption[];
  fit: Fit | null;
  prep: PrepPack;
  network: Network;
  offer: Offer | null;
  myName: string | null;
}) {
  const router = useRouter();
  const [app, setApp] = useState(detail.application);
  const [events, setEvents] = useState(detail.events);
  const [tasks, setTasks] = useState(detail.tasks);
  // Server props win when the page is refreshed (e.g. after the JD changes).
  const [seen, setSeen] = useState(detail);
  if (seen !== detail) {
    setSeen(detail);
    setApp(detail.application);
    setEvents(detail.events);
    setTasks(detail.tasks);
  }

  const reload = useCallback(async () => {
    try {
      const d = await api<JobDetail>(`/api/applications/${app.id}`);
      setApp(d.application);
      setEvents(d.events);
      setTasks(d.tasks);
    } catch {
      /* the page still shows the last good state */
    }
  }, [app.id]);

  const patch = useCallback(
    async (values: Partial<Application>) => {
      const before = app;
      setApp((a) => ({ ...a, ...values }));
      try {
        const updated = await api<Application>(`/api/applications/${app.id}`, { method: "PATCH", json: values });
        setApp(updated);
        void reload();
        if (SERVER_DERIVED.some((k) => k in values)) router.refresh();
        return true;
      } catch (err) {
        setApp(before);
        toast.error("Couldn't save that change", {
          description: err instanceof ApiError ? Object.values(err.fields)[0] ?? err.message : undefined,
        });
        return false;
      }
    },
    [app, reload, router],
  );

  async function remove() {
    if (!window.confirm(`Delete ${app.role} at ${app.company}? Its rounds, notes and tasks go with it.`)) return;
    try {
      await api(`/api/applications/${app.id}`, { method: "DELETE" });
      toast.success("Application deleted");
      router.push("/dashboard/applications");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't delete it.");
    }
  }

  const openTasks = tasks.filter((t) => !t.done_at).length;

  return (
    <div className="mx-auto w-full max-w-[1180px]">
      <nav aria-label="Breadcrumb" className="mb-4 flex min-w-0 items-center gap-1 text-[13px] text-fg-3">
        <Link href="/dashboard/applications" className="rounded hover:text-fg">
          Applications
        </Link>
        <ChevronRight className="size-3.5 shrink-0" aria-hidden />
        <span className="truncate text-fg-2" aria-current="page">
          {app.company}
        </span>
      </nav>

      <Header app={app} onPatch={patch} onDelete={remove} />
      <Facts app={app} openTasks={openTasks} />

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          <DescriptionPanel app={app} fit={fit} resumes={resumes} onPatch={patch} />
          <RoundsPanel
            applicationId={app.id}
            rounds={events.filter((e) => e.kind === "interview")}
            onChange={reload}
          />
          <PrepPanel jobId={app.id} prep={prep} hasPosting={(app.job_description ?? "").trim().length > 60} />
          <Timeline applicationId={app.id} events={events} onChange={reload} />
        </div>
        <aside className="flex min-w-0 flex-col gap-5" aria-label="Job details">
          <Panel title="Tasks" id="tasks" action={<span className="text-xs text-fg-3 tabular-nums">{openTasks} open</span>}>
            <TaskList
              tasks={tasks}
              applicationId={app.id}
              onTasks={(next: JobTask[]) => setTasks(next)}
              onChange={reload}
              empty="Follow-ups, prep and paperwork for this job."
            />
          </Panel>
          {(offer || app.status === "offer") && <OfferCard jobId={app.id} offer={offer} />}
          <PeoplePanel job={{ id: app.id, company: app.company, role: app.role }} network={network} myName={myName} />
          <DocumentsCard app={app} resumes={resumes} letters={letters} onPatch={patch} />
          <DetailsCard app={app} onPatch={patch} />
        </aside>
      </div>
    </div>
  );
}

function Header({
  app,
  onPatch,
  onDelete,
}: {
  app: Application;
  onPatch: (v: Partial<Application>) => Promise<boolean>;
  onDelete: () => void;
}) {
  const sub = [app.company, app.location, workModeLabel(app.work_mode)].filter(Boolean).join(" · ");
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] text-balance">{app.role}</h1>
        <p className="mt-1 truncate text-[15px] text-fg-2">{sub}</p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <div className="relative">
          <span className={cn("pointer-events-none absolute top-1/2 left-3 size-2 -translate-y-1/2 rounded-full", statusDot(app.status))} />
          <select
            aria-label="Stage"
            value={app.status}
            onChange={(e) => onPatch({ status: e.target.value as AppStatus })}
            className="h-9 cursor-pointer appearance-none rounded-full border border-line-2 bg-white pr-8 pl-7 text-sm font-medium outline-none hover:bg-paper focus-visible:ring-4 focus-visible:ring-brand/20"
          >
            {STATUSES.map((s) => (
              <option key={s.status} value={s.status}>
                {s.label}
              </option>
            ))}
          </select>
          <ChevronRight className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 rotate-90 text-fg-3" aria-hidden />
        </div>
        <div className="relative">
          <select
            aria-label="Priority"
            value={String(app.priority ?? 0)}
            onChange={(e) => onPatch({ priority: Number(e.target.value) })}
            className="h-9 cursor-pointer appearance-none rounded-full border border-line-2 bg-white pr-8 pl-3 text-sm outline-none hover:bg-paper focus-visible:ring-4 focus-visible:ring-brand/20"
          >
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.value === 0 ? "No priority" : `${p.label} priority`}
              </option>
            ))}
          </select>
          <ChevronRight className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 rotate-90 text-fg-3" aria-hidden />
        </div>
        {app.job_url && (
          <a
            href={app.job_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-2 bg-white px-3.5 text-sm font-medium hover:bg-paper focus-visible:ring-4 focus-visible:ring-brand/20 focus-visible:outline-none"
          >
            Posting <ExternalLink className="size-3.5" aria-hidden />
          </a>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="More actions"
            className="inline-flex size-9 items-center justify-center rounded-full border border-line-2 bg-white text-fg-2 outline-none hover:bg-paper focus-visible:ring-4 focus-visible:ring-brand/20"
          >
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem render={<Link href={`/dashboard/cover-letters/new?job=${app.id}`} />}>
              <PenLine /> Write a cover letter
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={onDelete}>
              <Trash2 /> Delete application
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

function Facts({ app, openTasks }: { app: Application; openTasks: number }) {
  const hydrated = useHydrated();
  const today = hydrated ? todayYmd() : null;
  const salary = formatSalary(app);
  const items: { label: string; value: React.ReactNode; tone?: string }[] = [];
  items.push({ label: "Applied", value: app.applied_on ? formatDay(app.applied_on, { day: "numeric", month: "short", year: "numeric" }) : "Not yet" });
  if (app.deadline) {
    const n = today ? Math.round((Date.parse(app.deadline) - Date.parse(today)) / 86_400_000) : null;
    const open = app.status === "wishlist" || app.status === "applied";
    items.push({
      label: "Closes",
      value: today ? `${formatDay(app.deadline)} · ${relativeDays(app.deadline, today)}` : formatDay(app.deadline),
      tone: open && n != null && n <= 3 && n >= 0 ? "text-[#b4233c]" : undefined,
    });
  }
  items.push({ label: "Salary", value: salary ?? "Not listed" });
  items.push({ label: "Source", value: app.source ?? "Not set" });
  items.push({ label: "Open tasks", value: openTasks });
  return (
    <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:flex">
      {items.map((i, n) => (
        <div key={i.label} className={cn("min-w-0 bg-white px-4 py-3 sm:flex-1", items.length % 2 === 1 && n === items.length - 1 && "col-span-2")}>
          <dt className="text-xs text-fg-3">{i.label}</dt>
          <dd className={cn("mt-0.5 truncate text-sm font-medium tabular-nums", i.tone)}>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function DocumentsCard({
  app,
  resumes,
  letters,
  onPatch,
}: {
  app: Application;
  resumes: DocOption[];
  letters: DocOption[];
  onPatch: (v: Partial<Application>) => Promise<boolean>;
}) {
  const selectCls =
    "h-9 w-full min-w-0 cursor-pointer rounded-lg border border-line-2 bg-white px-2.5 text-sm outline-none focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15";
  return (
    <Panel title="Documents" id="documents">
      <div className="flex flex-col gap-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="doc-resume" className="flex items-center gap-1.5 text-[13px] text-fg-2">
              <FileText className="size-3.5 text-fg-3" aria-hidden /> Résumé sent
            </label>
            {app.resume_id && (
              <Link href={`/dashboard/resumes/${app.resume_id}/edit?job=${app.id}`} className="text-xs font-medium text-brand hover:underline">
                Open
              </Link>
            )}
          </div>
          {resumes.length ? (
            <select
              id="doc-resume"
              value={app.resume_id ?? ""}
              onChange={(e) => onPatch({ resume_id: e.target.value || null })}
              className={selectCls}
            >
              <option value="">None linked</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                  {r.primary ? " (primary)" : ""}
                </option>
              ))}
            </select>
          ) : (
            <Link href="/dashboard/resumes/new" className="text-sm font-medium text-brand hover:underline">
              Create a résumé
            </Link>
          )}
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="doc-letter" className="flex items-center gap-1.5 text-[13px] text-fg-2">
              <Mail className="size-3.5 text-fg-3" aria-hidden /> Cover letter
            </label>
            {app.cover_letter_id && (
              <Link href={`/dashboard/cover-letters/${app.cover_letter_id}/edit`} className="text-xs font-medium text-brand hover:underline">
                Open
              </Link>
            )}
          </div>
          {letters.length > 0 && (
            <select
              id="doc-letter"
              value={app.cover_letter_id ?? ""}
              onChange={(e) => onPatch({ cover_letter_id: e.target.value || null })}
              className={selectCls}
            >
              <option value="">None linked</option>
              {letters.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
          )}
          <Link
            href={`/dashboard/cover-letters/new?job=${app.id}`}
            className={cn("inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline", letters.length > 0 && "mt-2")}
          >
            <PenLine className="size-3.5" aria-hidden /> Write one for this job
          </Link>
        </div>
      </div>
    </Panel>
  );
}

