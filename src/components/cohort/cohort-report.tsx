"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Copy, Download, RefreshCw, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import type { CohortReport } from "@/lib/api/types";
import { needsNudge, rate, stageOf, summarize, toCsv, type Stage } from "@/lib/cohort/report";
import { MIN_SAMPLE } from "@/lib/insights/funnel";
import { todayYmd, useHydrated } from "@/lib/jobs/dates";
import { Hint, MiniButton, Panel } from "@/components/jobs/kit";
import { ConfirmDialog } from "@/components/network/confirm";
import { cn } from "@/lib/utils";

const STAGE_TONE: Record<Stage, string> = {
  Placed: "bg-[#e3f4ea] text-[#1f7a4d]",
  Offer: "bg-[#fdf1d3] text-[#7a5200]",
  Interviewing: "bg-[#e1efff] text-[#1d5a9e]",
  Applying: "bg-paper-2 text-fg-2",
  "Getting started": "bg-paper text-fg-3",
};

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-line bg-white p-4">
      <dt className="text-[13px] text-fg-3">{label}</dt>
      <dd className="mt-1">
        <span className="block text-2xl font-semibold tabular-nums tracking-[-0.02em]">{value}</span>
        {sub && <span className="mt-0.5 block text-xs text-fg-3">{sub}</span>}
      </dd>
    </div>
  );
}

export function CohortReportView({ report: initial }: { report: CohortReport }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [report, setReport] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"delete" | "rotate" | { removeId: string; name: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const sum = useMemo(() => summarize(report.snapshots, report.member_count), [report]);
  const today = hydrated ? todayYmd() : null;
  const nudges = useMemo(() => (today ? needsNudge(report.snapshots, today) : []), [report, today]);
  const pct = (part: number) => rate(part, sum.sharing) ?? "—";
  const withheld = !sum.ratesShown;

  function download() {
    const blob = new Blob(["\ufeff" + toCsv(report.snapshots)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.cohort.name.replace(/[^\w-]+/g, "-").toLowerCase()}-placement-${todayYmd()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid grid-cols-1 gap-5">
      <Link href="/dashboard/cohort" className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-fg-2 hover:text-fg">
        <ArrowLeft className="size-4" aria-hidden /> All cohorts
      </Link>

      <div className="rounded-xl border border-line bg-paper px-4 py-3 text-sm text-fg-2">
        <strong className="font-medium text-fg">Built from what members chose to share.</strong>{" "}
        {sum.sharing} of {sum.members} {sum.members === 1 ? "member shares" : "members share"} progress. Everyone else is counted
        as a member and nothing more. Figures below describe the sharing members only, not the whole cohort.
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5" aria-label="Cohort summary">
        <Stat label="Members" value={sum.members} sub={`${sum.sharing} sharing`} />
        <Stat label="Applying" value={withheld ? sum.applying : `${sum.applying} · ${pct(sum.applying)}`} sub="of sharing members" />
        <Stat label="Interviewing" value={withheld ? sum.interviewing : `${sum.interviewing} · ${pct(sum.interviewing)}`} sub="have reached an interview" />
        <Stat label="With an offer" value={withheld ? sum.withOffer : `${sum.withOffer} · ${pct(sum.withOffer)}`} sub="offer or accepted" />
        <Stat label="Placed" value={withheld ? sum.placed : `${sum.placed} · ${pct(sum.placed)}`} sub="accepted an offer" />
      </dl>
      {withheld && (
        <Hint>
          Percentages appear once at least {MIN_SAMPLE} members share. With fewer, a rate would mislead, so you see counts only.
        </Hint>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Panel title="Activity, last 30 days" id="activity" className="lg:col-span-1">
          <dl className="grid gap-3 text-sm">
            <div className="flex justify-between"><dt className="text-fg-3">Applications in play</dt><dd className="font-semibold tabular-nums">{sum.applications}</dd></div>
            <div className="flex justify-between"><dt className="text-fg-3">Interview rounds</dt><dd className="font-semibold tabular-nums">{sum.interviews30d}</dd></div>
            <div className="flex justify-between"><dt className="text-fg-3">Practice answers</dt><dd className="font-semibold tabular-nums">{sum.practice30d}</dd></div>
          </dl>
        </Panel>

        <Panel title="Worth a conversation" id="nudges" className="lg:col-span-2">
          {nudges.length === 0 ? (
            <p className="text-sm text-fg-3">{today ? "Every sharing member has applied and been active recently." : "Checking…"}</p>
          ) : (
            <ul className="divide-y divide-line">
              {nudges.map((n) => (
                <li key={n.member.member_id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 truncate font-medium">{n.member.display_name}</span>
                  <span className="shrink-0 text-fg-3">{n.reason}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-fg-3">A prompt to reach out, not a verdict. Members placed already are left out.</p>
        </Panel>
      </div>

      <Panel
        title="Members who share"
        id="members"
        action={
          <MiniButton tone="outline" onClick={download} disabled={report.snapshots.length === 0}>
            <Download /> Download CSV
          </MiniButton>
        }
      >
        {report.snapshots.length === 0 ? (
          <Hint>No one is sharing yet. Share the invite code and ask members to switch sharing on from their Cohort page.</Hint>
        ) : (
          <div className="relative -mx-1 overflow-x-auto px-1">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[13px] text-fg-3">
                  <th scope="col" className="py-2 pr-3 font-medium">Name</th>
                  <th scope="col" className="px-3 py-2 font-medium">Stage</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Applied</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Interviews</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Offers</th>
                  <th scope="col" className="px-3 py-2 font-medium">Last active</th>
                  <th scope="col" className="py-2 pl-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...report.snapshots].sort((a, b) => a.display_name.localeCompare(b.display_name)).map((s) => {
                  const stage = stageOf(s);
                  return (
                    <tr key={s.member_id}>
                      <th scope="row" className="py-2.5 pr-3 font-medium">{s.display_name}</th>
                      <td className="px-3 py-2.5"><span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", STAGE_TONE[stage])}>{stage}</span></td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{s.applied + s.interviewing + s.offer + s.rejected + s.accepted}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{s.interviews_30d}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{s.offer + s.accepted}</td>
                      <td className="px-3 py-2.5 text-fg-2">{s.last_active_on ?? "—"}</td>
                      <td className="py-2.5 pl-3 text-right">
                        <MiniButton aria-label={`Remove ${s.display_name} from the cohort`} onClick={() => setConfirm({ removeId: s.member_id, name: s.display_name })}>
                          <Trash2 />
                        </MiniButton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="Invite and manage" id="manage">
        <div className="flex flex-wrap items-center gap-3">
          <code className="rounded-lg bg-paper-2 px-3 py-1.5 font-mono text-sm tracking-wider" data-testid="invite-code">{report.cohort.invite_code}</code>
          <MiniButton
            tone="outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(report.cohort.invite_code);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              } catch {}
            }}
          >
            <Copy /> {copied ? "Copied" : "Copy code"}
          </MiniButton>
          <MiniButton onClick={() => setConfirm("rotate")}>
            <RefreshCw /> New code
          </MiniButton>
          <MiniButton className="ml-auto text-[#b4233c]" onClick={() => setConfirm("delete")}>
            Delete cohort
          </MiniButton>
        </div>
        <p className="mt-3 text-[13px] text-fg-3">
          Anyone with the code can join, so share it with your group only. A new code stops the old one working; existing members stay.
        </p>
        {error && <p role="alert" className="mt-3 text-sm text-[#b4233c]">{error}</p>}
      </Panel>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(v) => !v && setConfirm(null)}
        title={confirm === "delete" ? "Delete this cohort?" : confirm === "rotate" ? "Replace the invite code?" : `Remove ${confirm?.name ?? "this member"}?`}
        description={
          confirm === "delete"
            ? "Every member's shared counts are deleted and the cohort is removed. Members keep all of their own Sparr data."
            : confirm === "rotate"
              ? "The current code stops working. People already in the cohort stay."
              : "They leave the cohort and their shared counts are deleted. They can rejoin with the code."
        }
        confirmLabel={confirm === "delete" ? "Delete cohort" : confirm === "rotate" ? "New code" : "Remove"}
        onConfirm={async () => {
          try {
            if (confirm === "delete") {
              await api(`/api/cohorts/${report.cohort.id}`, { method: "DELETE" });
              router.push("/dashboard/cohort");
              router.refresh();
            } else if (confirm === "rotate") {
              const { invite_code } = await api<{ invite_code: string }>(`/api/cohorts/${report.cohort.id}/rotate-code`, { method: "POST" });
              setReport((r) => ({ ...r, cohort: { ...r.cohort, invite_code } }));
            } else if (confirm) {
              await api(`/api/cohorts/${report.cohort.id}/members/${confirm.removeId}`, { method: "DELETE" });
              setReport((r) => ({
                ...r,
                member_count: r.member_count - 1,
                sharing_count: r.sharing_count - 1,
                snapshots: r.snapshots.filter((s) => s.member_id !== confirm.removeId),
                members: r.members.filter((m) => m.id !== confirm.removeId),
              }));
            }
          } catch (e) {
            setError(e instanceof ApiError ? e.message : "That did not work. Try again.");
          }
        }}
      />
    </div>
  );
}
