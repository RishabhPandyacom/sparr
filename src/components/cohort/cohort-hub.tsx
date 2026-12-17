"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, GraduationCap, LogOut, Plus } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import type { CohortRow, MySnapshot } from "@/lib/api/types";
import { Hint, MiniButton, Panel, inputCls } from "@/components/jobs/kit";
import { ConfirmDialog } from "@/components/network/confirm";

type Entry = { cohort: CohortRow; snapshot: MySnapshot | null };

function Shared({ s }: { s: MySnapshot }) {
  const rows: [string, number][] = [
    ["Wishlist", s.wishlist], ["Applied", s.applied], ["Interviewing", s.interviewing], ["Offers", s.offer],
    ["Rejected", s.rejected], ["Accepted", s.accepted], ["Interviews, 30 days", s.interviews_30d], ["Practice answers, 30 days", s.practice_30d],
  ];
  return (
    <div className="mt-3 rounded-xl border border-line bg-paper p-4">
      <p className="text-[13px] font-medium text-fg-2">This is everything your admin can see</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-4">
        <div className="col-span-full flex justify-between sm:col-span-2">
          <dt className="text-fg-3">Name</dt>
          <dd className="font-medium">{s.display_name}</dd>
        </div>
        <div className="col-span-full flex justify-between sm:col-span-2">
          <dt className="text-fg-3">Last active</dt>
          <dd className="font-medium">{s.last_active_on ?? "No activity yet"}</dd>
        </div>
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2">
            <dt className="text-fg-3">{k}</dt>
            <dd className="font-medium tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[13px] text-fg-3">No company names, notes, contacts, résumés or answers are ever shared.</p>
    </div>
  );
}

export function CohortHub({ initial }: { initial: Entry[] }) {
  const router = useRouter();
  const [entries, setEntries] = useState(initial);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [school, setSchool] = useState("");
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<CohortRow | null>(null);

  async function run<T>(fn: () => Promise<T>) {
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong.");
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const c = await api<CohortRow>("/api/cohorts/join", { method: "POST", json: { code } });
      setEntries((p) => (p.some((x) => x.cohort.id === c.id) ? p : [...p, { cohort: c, snapshot: null }]));
      setCode("");
    });
  };

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const c = await api<CohortRow>("/api/cohorts", { method: "POST", json: { name, school: school || null } });
      setEntries((p) => [...p, { cohort: c, snapshot: null }]);
      setName("");
      setSchool("");
      setCreating(false);
      router.refresh();
    });
  };

  const toggle = (c: CohortRow, share: boolean) =>
    void run(async () => {
      await api(`/api/cohorts/${c.id}/membership`, { method: "PATCH", json: { share_progress: share } });
      const snapshot = share ? await api<MySnapshot | null>(`/api/cohorts/${c.id}/my-snapshot`) : null;
      setEntries((p) => p.map((x) => (x.cohort.id === c.id ? { cohort: { ...x.cohort, share_progress: share }, snapshot } : x)));
    });

  return (
    <div className="grid grid-cols-1 gap-5">
      {entries.length === 0 && (
        <Hint>
          You are not in a cohort. If your programme, class or careers team uses Sparr, enter the invite code they gave you below.
        </Hint>
      )}

      {entries.map(({ cohort: c, snapshot }) => (
        <Panel key={c.id} id={`cohort-${c.id}`} title={c.name} icon={GraduationCap} action={c.role === "admin" ? <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-brand">Admin</span> : undefined}>
          {c.school && <p className="-mt-1 mb-3 text-sm text-fg-3">{c.school}</p>}
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={c.share_progress}
              disabled={busy}
              onChange={(e) => toggle(c, e.target.checked)}
              className="mt-0.5 size-4 accent-[#5b3df5]"
            />
            <span>
              <span className="font-medium">Share my progress with this cohort&apos;s admins</span>
              <span className="block text-[13px] text-fg-3">
                Off by default. When on, admins see your name and counts of jobs at each stage. Switch it off and your counts are deleted from the cohort.
              </span>
            </span>
          </label>
          {c.share_progress && snapshot && <Shared s={snapshot} />}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {c.role === "admin" && (
              <Link href={`/dashboard/cohort/${c.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-fg px-4 text-[13px] font-medium text-white hover:bg-black">
                Placement report <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            )}
            <MiniButton onClick={() => setLeaving(c)}>
              <LogOut /> Leave
            </MiniButton>
          </div>
        </Panel>
      ))}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Panel title="Join with a code" id="join">
          <form onSubmit={join} className="grid gap-3">
            <label className="grid gap-1.5 text-[13px] font-medium text-fg-2">
              Invite code
              <input
                className={`${inputCls} font-mono uppercase tracking-wider`}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12))}
                placeholder="SYDNEY27"
                autoComplete="off"
              />
            </label>
            <div>
              <MiniButton tone="solid" type="submit" disabled={busy || code.length < 6}>
                Join cohort
              </MiniButton>
            </div>
          </form>
        </Panel>

        <Panel title="Run a cohort" id="create">
          {creating ? (
            <form onSubmit={create} className="grid gap-3">
              <label className="grid gap-1.5 text-[13px] font-medium text-fg-2">
                Name
                <input className={inputCls} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Business Analytics 2027" />
              </label>
              <label className="grid gap-1.5 text-[13px] font-medium text-fg-2">
                School or team (optional)
                <input className={inputCls} value={school} maxLength={120} onChange={(e) => setSchool(e.target.value)} />
              </label>
              <div className="flex gap-2">
                <MiniButton tone="solid" type="submit" disabled={busy || !name.trim()}>
                  Create cohort
                </MiniButton>
                <MiniButton onClick={() => setCreating(false)}>Cancel</MiniButton>
              </div>
            </form>
          ) : (
            <>
              <p className="text-sm text-fg-2">
                Careers teams and course leads: create a cohort, share its invite code, and see a placement report built only from what members choose to share.
              </p>
              <div className="mt-3">
                <MiniButton tone="outline" onClick={() => setCreating(true)}>
                  <Plus /> New cohort
                </MiniButton>
              </div>
            </>
          )}
        </Panel>
      </div>

      {error && (
        <p role="alert" className="text-sm text-[#b4233c]">
          {error}
        </p>
      )}

      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(v) => !v && setLeaving(null)}
        title={`Leave ${leaving?.name ?? "this cohort"}?`}
        description="Your shared counts are deleted from the cohort. You can rejoin later with the invite code."
        confirmLabel="Leave cohort"
        onConfirm={async () => {
          if (!leaving) return;
          try {
            await api(`/api/cohorts/${leaving.id}/membership`, { method: "DELETE" });
            setEntries((p) => p.filter((x) => x.cohort.id !== leaving.id));
          } catch (e) {
            setError(e instanceof ApiError ? e.message : "Could not leave.");
          }
        }}
      />
    </div>
  );
}
