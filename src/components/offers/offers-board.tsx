"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { HandCoins, Lightbulb, Pencil, Plus, SlidersHorizontal, Trash2, Trophy } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api/client";
import type { Offer } from "@/lib/api/types";
import {
  compareOffers,
  DEFAULT_WEIGHTS,
  FACTORS,
  fmt,
  mixedCurrencies,
  observations,
  OFFER_STATUSES,
  type OfferStatus,
  type Scored,
  type Weights,
} from "@/lib/offers/compare";
import { CURRENCIES, WORK_MODES, workModeLabel } from "@/lib/jobs/model";
import { formatDay, relativeDays, todayYmd, useHydrated } from "@/lib/jobs/dates";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/network/confirm";
import { Hint, MiniButton, Panel, inputCls } from "@/components/jobs/kit";
import { cn } from "@/lib/utils";

export type OfferJob = { id: string; company: string; role: string; status: string };

// Weights are a personal preference, kept on this device.
const KEY = "sparr.offer-weights";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const readRaw = () => window.localStorage.getItem(KEY) ?? "";
function writeWeights(w: Weights) {
  window.localStorage.setItem(KEY, JSON.stringify(w));
  listeners.forEach((l) => l());
}
function parseWeights(raw: string): Weights {
  try {
    const v = JSON.parse(raw) as Partial<Weights>;
    const out = { ...DEFAULT_WEIGHTS };
    for (const f of FACTORS) {
      const n = Number(v[f.key]);
      if (Number.isFinite(n) && n >= 0 && n <= 5) out[f.key] = n;
    }
    return out;
  } catch {
    return DEFAULT_WEIGHTS;
  }
}

export function OffersBoard({ initial, jobs, editId }: { initial: Offer[]; jobs: OfferJob[]; editId: string | null }) {
  const hydrated = useHydrated();
  const today = hydrated ? todayYmd() : null;
  const [offers, setOffers] = useState(initial);
  const [editing, setEditing] = useState<string | null>(editId && initial.some((o) => o.id === editId) ? editId : null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Offer | null>(null);
  const raw = useSyncExternalStore(subscribe, readRaw, () => "");
  const weights = useMemo(() => (raw ? parseWeights(raw) : DEFAULT_WEIGHTS), [raw]);

  const scored = useMemo(() => compareOffers(offers, weights), [offers, weights]);
  const notes = useMemo(() => (today ? observations(scored, today) : []), [scored, today]);
  const leader = scored.length > 1 ? scored.find((s) => s.rank === 1 && s.offer.status !== "declined") : null;
  const current = offers.find((o) => o.id === editing) ?? null;

  async function save(id: string, values: Partial<Offer>) {
    const before = offers;
    setOffers((list) => list.map((o) => (o.id === id ? { ...o, ...values } : o)));
    try {
      const row = await api<Offer>(`/api/offers/${id}`, { method: "PATCH", json: values });
      setOffers((list) => list.map((o) => (o.id === id ? row : o)));
      return true;
    } catch (e) {
      setOffers(before);
      toast.error("Couldn't save", { description: e instanceof ApiError ? Object.values(e.fields)[0] ?? e.message : undefined });
      return false;
    }
  }

  async function create(values: { application_id?: string; company?: string; role?: string }) {
    try {
      const row = await api<Offer>("/api/offers", { method: "POST", json: values });
      setOffers((list) => [...list, row]);
      setAdding(false);
      setEditing(row.id);
    } catch (e) {
      toast.error("Couldn't add the offer", { description: e instanceof ApiError ? e.message : undefined });
    }
  }

  async function remove(o: Offer) {
    try {
      await api(`/api/offers/${o.id}`, { method: "DELETE" });
      setOffers((list) => list.filter((x) => x.id !== o.id));
    } catch {
      toast.error("Couldn't delete the offer");
    }
  }

  if (offers.length === 0) {
    return (
      <>
        <div className="rounded-2xl border border-dashed border-line-2 bg-white/60 px-6 py-14 text-center">
          <HandCoins className="mx-auto size-6 text-fg-3" />
          <p className="mt-3 text-[15px] font-medium">No offers yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-fg-2">
            When one arrives, record the numbers here. Add a second and Sparr lines them up side by side, weighted by what matters to you.
          </p>
          <MiniButton tone="solid" className="mt-5" onClick={() => setAdding(true)}>
            <Plus /> Add an offer
          </MiniButton>
        </div>
        <AddOfferDialog open={adding} onOpenChange={setAdding} jobs={jobs.filter((j) => !offers.some((o) => o.application_id === j.id))} onCreate={create} />
      </>
    );
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel title="What stands out" icon={Lightbulb} id="offer-notes">
          {leader && leader.total !== null && (
            <div className="mb-3 flex items-center gap-3 rounded-xl bg-mint/70 px-4 py-3">
              <Trophy className="size-4 shrink-0" aria-hidden />
              <p className="text-[14px]">
                <span className="font-semibold">{leader.offer.company}</span> leads on your weights, {leader.total}/100.
              </p>
            </div>
          )}
          {notes.length ? (
            <ul className="space-y-2">
              {notes.filter((n) => !n.includes("leads on your weights")).map((n, i) => (
                <li key={i} className="flex gap-2 text-[13.5px] text-fg-2">
                  <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-fg-3" />
                  {n}
                </li>
              ))}
            </ul>
          ) : (
            <Hint>Add a second offer to compare them.</Hint>
          )}
          <p className="mt-4 text-[12px] text-fg-3">
            Worked out only from what you entered. No tax, cost-of-living or exchange rates are assumed; check those for your situation.
          </p>
        </Panel>
        <Panel
          title="What matters to you"
          icon={SlidersHorizontal}
          id="offer-weights"
          action={
            <button type="button" onClick={() => writeWeights(DEFAULT_WEIGHTS)} className="text-xs text-fg-3 hover:text-fg">
              Reset
            </button>
          }
        >
          <ul className="space-y-2.5">
            {FACTORS.map((f) => (
              <li key={f.key} className="grid grid-cols-[110px_minmax(0,1fr)_20px] items-center gap-3">
                <label htmlFor={`w-${f.key}`} className="truncate text-[13px]" title={f.hint}>{f.label}</label>
                <input
                  id={`w-${f.key}`}
                  type="range"
                  min={0}
                  max={5}
                  step={1}
                  value={weights[f.key]}
                  onChange={(e) => writeWeights({ ...weights, [f.key]: Number(e.target.value) })}
                  aria-valuetext={weights[f.key] === 0 ? "Ignored" : `${weights[f.key]} of 5`}
                  className="w-full accent-[#171512]"
                />
                <span className="text-right text-[12.5px] tabular-nums text-fg-3">{weights[f.key]}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] text-fg-3">0 leaves a factor out. Saved on this device.</p>
        </Panel>
      </div>

      <section aria-labelledby="compare-h" className="min-w-0 rounded-2xl border border-line bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 id="compare-h" className="text-[15px] font-semibold">Side by side</h2>
          <MiniButton tone="solid" onClick={() => setAdding(true)}>
            <Plus /> Add offer
          </MiniButton>
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-[13.5px]">
            <thead>
              <tr>
                <th scope="col" className="w-[180px] px-5 py-3 text-left text-[12px] font-medium text-fg-3">
                  <span className="sr-only">Measure</span>
                </th>
                {scored.map((s) => (
                  <th key={s.offer.id} scope="col" className="min-w-[200px] px-4 py-3 text-left align-top font-normal">
                    <OfferHead s={s} leader={leader?.offer.id === s.offer.id} onEdit={() => setEditing(s.offer.id)} onDelete={() => setDeleting(s.offer)} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <Row label="Score">
                {scored.map((s) => (
                  <td key={s.offer.id} className="px-4 py-2.5">
                    {s.total === null ? (
                      <span className="text-fg-3">Add pay or ratings</span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <span className="text-[18px] font-semibold tabular-nums">{s.total}</span>
                        <span className="h-1.5 w-20 overflow-hidden rounded-full bg-paper-2" aria-hidden>
                          <span className="block h-full rounded-full bg-fg" style={{ width: `${s.total}%` }} />
                        </span>
                        {s.coverage < 0.999 && <span className="text-[11.5px] text-fg-3">{Math.round(s.coverage * 100)}% rated</span>}
                      </span>
                    )}
                  </td>
                ))}
              </Row>
              <Section label="Money" />
              <MoneyRow label="Per year" hint="Base, bonus, equity per year and benefits" scored={scored} pick={(s) => s.money.annual} strong />
              <MoneyRow label="First year" hint="Per year plus sign-on and relocation" scored={scored} pick={(s) => s.money.firstYear} />
              <MoneyRow label="Base salary" scored={scored} pick={(s) => s.money.base} />
              <MoneyRow label="Bonus" scored={scored} pick={(s) => s.money.bonus} />
              <MoneyRow label="Equity per year" scored={scored} pick={(s) => s.money.equityPerYear} />
              <MoneyRow label="Benefits per year" scored={scored} pick={(s) => s.money.benefits} />
              <MoneyRow label="One-off cash" scored={scored} pick={(s) => s.money.oneOff} />
              {mixedCurrencies(offers) && (
                <tr>
                  <td colSpan={scored.length + 1} className="px-5 pb-2 text-[12px] text-[#9a6700]">
                    Different currencies: money is compared within each currency only.
                  </td>
                </tr>
              )}
              <Section label="Terms" />
              <Row label="Leave">
                {scored.map((s) => (
                  <td key={s.offer.id} className="px-4 py-2.5 tabular-nums">{s.offer.pto_days != null ? `${s.offer.pto_days} days` : <Dash />}</td>
                ))}
              </Row>
              <Row label="Work mode">
                {scored.map((s) => (
                  <td key={s.offer.id} className="px-4 py-2.5">{workModeLabel(s.offer.work_mode) ?? <Dash />}</td>
                ))}
              </Row>
              <Row label="Start">
                {scored.map((s) => (
                  <td key={s.offer.id} className="px-4 py-2.5">{s.offer.start_on ? formatDay(s.offer.start_on, { day: "numeric", month: "short", year: "numeric" }) : <Dash />}</td>
                ))}
              </Row>
              <Row label="Decide by">
                {scored.map((s) => (
                  <td key={s.offer.id} className="px-4 py-2.5">
                    {s.offer.decide_by ? (
                      <>
                        {formatDay(s.offer.decide_by)}
                        {today && s.offer.status !== "accepted" && s.offer.status !== "declined" && (
                          <span className="text-fg-3"> · {relativeDays(s.offer.decide_by, today)}</span>
                        )}
                      </>
                    ) : (
                      <Dash />
                    )}
                  </td>
                ))}
              </Row>
              <Section label="Your ratings" />
              {FACTORS.filter((f) => !f.computed).map((f) => (
                <Row key={f.key} label={f.label} hint={f.hint} muted={weights[f.key] === 0}>
                  {scored.map((s) => (
                    <td key={s.offer.id} className="px-4 py-2">
                      <Rating
                        label={`${f.label} for ${s.offer.company}`}
                        value={s.offer.ratings?.[f.key] ?? null}
                        onChange={(v) => {
                          const ratings = { ...s.offer.ratings };
                          if (v === null) delete ratings[f.key];
                          else ratings[f.key] = v;
                          void save(s.offer.id, { ratings });
                        }}
                      />
                    </td>
                  ))}
                </Row>
              ))}
              <Section label="Status" />
              <Row label="Where it stands">
                {scored.map((s) => (
                  <td key={s.offer.id} className="px-4 py-2.5">
                    <label htmlFor={`st-${s.offer.id}`} className="sr-only">Status for {s.offer.company}</label>
                    <select
                      id={`st-${s.offer.id}`}
                      value={s.offer.status}
                      onChange={(e) => save(s.offer.id, { status: e.target.value as OfferStatus })}
                      className={cn(inputCls, "h-8 w-auto text-[13px]")}
                    >
                      {OFFER_STATUSES.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </td>
                ))}
              </Row>
            </tbody>
          </table>
        </div>
      </section>

      <AddOfferDialog open={adding} onOpenChange={setAdding} jobs={jobs.filter((j) => !offers.some((o) => o.application_id === j.id))} onCreate={create} />
      {current && (
        <EditOfferDialog
          key={current.id}
          offer={current}
          onOpenChange={(v) => {
            if (v) return;
            setEditing(null);
            const url = new URL(window.location.href);
            url.searchParams.delete("edit");
            window.history.replaceState(null, "", url);
          }}
          onSave={(values) => save(current.id, values)}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title={deleting ? `Delete the ${deleting.company} offer?` : "Delete offer?"}
        description="The job stays on your board; only these offer details are removed."
        confirmLabel="Delete"
        onConfirm={() => (deleting ? remove(deleting) : undefined)}
      />
    </div>
  );
}

function OfferHead({ s, leader, onEdit, onDelete }: { s: Scored<Offer>; leader: boolean; onEdit: () => void; onDelete: () => void }) {
  const o = s.offer;
  return (
    <div className={cn("rounded-xl border px-3 py-2.5", leader ? "border-fg" : "border-line", o.status === "declined" && "opacity-60")}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold">{o.company}</p>
          <p className="truncate text-[12.5px] text-fg-3">{o.role}</p>
        </div>
        <span className="shrink-0 rounded-full bg-paper-2 px-1.5 py-px text-[11px] tabular-nums text-fg-2" title="Rank on your weights">
          #{s.rank}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-1">
        <MiniButton tone="outline" className="h-7 px-2.5" onClick={onEdit}>
          <Pencil /> Edit<span className="sr-only"> {o.company} offer</span>
        </MiniButton>
        {o.application_id && (
          <Link href={`/dashboard/applications/${o.application_id}`} className="rounded-full px-2 py-1 text-[12.5px] text-fg-3 hover:bg-paper-2 hover:text-fg">
            Job<span className="sr-only"> page for {o.company}</span>
          </Link>
        )}
        <MiniButton className="ml-auto h-7 px-2" onClick={onDelete} aria-label={`Delete ${o.company} offer`}>
          <Trash2 />
        </MiniButton>
      </div>
    </div>
  );
}

function Row({ label, hint, muted, children }: { label: string; hint?: string; muted?: boolean; children: React.ReactNode }) {
  return (
    <tr className={cn("border-t border-line/70", muted && "opacity-50")}>
      <th scope="row" className="px-5 py-2.5 text-left align-middle font-normal">
        <span className="block text-[13px] text-fg-2">{label}</span>
        {hint && <span className="block text-[11.5px] text-fg-3">{hint}</span>}
      </th>
      {children}
    </tr>
  );
}

function Section({ label }: { label: string }) {
  return (
    <tr>
      <th colSpan={99} scope="colgroup" className="bg-paper/70 px-5 pb-1.5 pt-4 text-left text-[11.5px] font-semibold uppercase tracking-[0.06em] text-fg-3">
        {label}
      </th>
    </tr>
  );
}

function MoneyRow({
  label,
  hint,
  scored,
  pick,
  strong,
}: {
  label: string;
  hint?: string;
  scored: Scored<Offer>[];
  pick: (s: Scored<Offer>) => number;
  strong?: boolean;
}) {
  const best = new Map<string, number>();
  for (const s of scored) best.set(s.offer.currency, Math.max(best.get(s.offer.currency) ?? 0, pick(s)));
  const many = new Map<string, number>();
  for (const s of scored) many.set(s.offer.currency, (many.get(s.offer.currency) ?? 0) + 1);
  return (
    <Row label={label} hint={hint}>
      {scored.map((s) => {
        const v = pick(s);
        const top = v > 0 && v === best.get(s.offer.currency) && (many.get(s.offer.currency) ?? 0) > 1;
        return (
          <td key={s.offer.id} className={cn("px-4 py-2.5 tabular-nums", strong && "text-[15px] font-semibold")}>
            {v > 0 ? (
              <span className={cn(top && "rounded-md bg-mint px-1.5 py-0.5")}>
                {fmt(v, s.offer.currency)}
                {top && <span className="sr-only"> (highest)</span>}
              </span>
            ) : (
              <Dash />
            )}
          </td>
        );
      })}
    </Row>
  );
}

const Dash = () => <span className="text-fg-3">—</span>;

function Rating({ label, value, onChange }: { label: string; value: number | null; onChange: (v: number | null) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} of 5`}
          onClick={() => onChange(value === n ? null : n)}
          className={cn(
            "size-6 rounded-md text-[11.5px] tabular-nums outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20",
            value !== null && n <= value ? "bg-fg text-white" : "bg-paper-2 text-fg-3 hover:bg-line",
          )}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

// ── Dialogs ─────────────────────────────────────────────────────────────────

function AddOfferDialog({
  open,
  onOpenChange,
  jobs,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  jobs: OfferJob[];
  onCreate: (v: { application_id?: string; company?: string; role?: string }) => Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <AddOfferForm jobs={jobs} onCreate={onCreate} />
      </DialogContent>
    </Dialog>
  );
}

function AddOfferForm({ jobs, onCreate }: { jobs: OfferJob[]; onCreate: (v: { application_id?: string; company?: string; role?: string }) => Promise<void> }) {
  const ranked = [...jobs].sort((a, b) => Number(b.status === "offer") - Number(a.status === "offer") || Number(b.status === "interviewing") - Number(a.status === "interviewing"));
  const [jobId, setJobId] = useState(ranked[0]?.status === "offer" || ranked[0]?.status === "interviewing" ? ranked[0].id : "");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    if (jobId) await onCreate({ application_id: jobId });
    else await onCreate({ company: String(f.get("company") ?? "").trim(), role: String(f.get("role") ?? "").trim() });
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <DialogTitle className="text-lg">Add an offer</DialogTitle>
      <DialogDescription className="text-fg-3">Pick the job it is for, and the job moves to Offer on your board.</DialogDescription>
      <div>
        <label htmlFor="ao-job" className="text-[12.5px] font-medium text-fg-2">Job</label>
        <select id="ao-job" value={jobId} onChange={(e) => setJobId(e.target.value)} className={cn(inputCls, "mt-1")}>
          <option value="">Not on my board</option>
          {ranked.map((j) => (
            <option key={j.id} value={j.id}>{j.role} · {j.company}</option>
          ))}
        </select>
      </div>
      {!jobId && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="ao-company" className="text-[12.5px] font-medium text-fg-2">Company</label>
            <input id="ao-company" name="company" required maxLength={120} className={cn(inputCls, "mt-1")} />
          </div>
          <div>
            <label htmlFor="ao-role" className="text-[12.5px] font-medium text-fg-2">Role</label>
            <input id="ao-role" name="role" required maxLength={120} className={cn(inputCls, "mt-1")} />
          </div>
        </div>
      )}
      <div className="flex justify-end">
        <MiniButton type="submit" tone="solid" disabled={busy}>
          <Plus /> Add offer
        </MiniButton>
      </div>
    </form>
  );
}

type NumKey = "base_salary" | "bonus" | "equity_total" | "vesting_years" | "sign_on" | "relocation" | "benefits_value" | "pto_days";

const NUM_FIELDS: { key: NumKey; label: string; hint?: string; money?: boolean }[] = [
  { key: "base_salary", label: "Base salary", hint: "Per year, before tax", money: true },
  { key: "bonus", label: "Expected bonus", hint: "Per year, as an amount", money: true },
  { key: "benefits_value", label: "Other benefits", hint: "Per year: super or 401(k) match, allowances", money: true },
  { key: "equity_total", label: "Equity grant", hint: "Total value over the vesting period", money: true },
  { key: "vesting_years", label: "Vesting years", hint: "Four if not stated" },
  { key: "sign_on", label: "Sign-on bonus", hint: "One-off", money: true },
  { key: "relocation", label: "Relocation", hint: "One-off", money: true },
  { key: "pto_days", label: "Leave days", hint: "Per year" },
];

function EditOfferDialog({
  offer,
  onOpenChange,
  onSave,
}: {
  offer: Offer;
  onOpenChange: (v: boolean) => void;
  onSave: (v: Partial<Offer>) => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "").trim();
    const values: Partial<Offer> = {
      company: s("company") || offer.company,
      role: s("role") || offer.role,
      currency: s("currency") || offer.currency,
      work_mode: (s("work_mode") || null) as Offer["work_mode"],
      start_on: s("start_on") || null,
      decide_by: s("decide_by") || null,
      notes: s("notes") || null,
    };
    for (const n of NUM_FIELDS) {
      const raw = s(n.key).replace(/[,\s]/g, "");
      values[n.key] = raw === "" ? null : Math.round(Number(raw));
      if (raw !== "" && !Number.isFinite(Number(raw))) {
        toast.error(`${n.label} needs to be a number.`);
        return;
      }
    }
    setBusy(true);
    const ok = await onSave(values);
    setBusy(false);
    if (ok) onOpenChange(false);
  }
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[620px]">
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="border-b border-line px-5 pb-4 pt-5">
            <DialogTitle className="text-lg">{offer.company} offer</DialogTitle>
            <DialogDescription className="mt-1 text-fg-3">Copy the figures from the written offer. Leave anything you don&apos;t know blank.</DialogDescription>
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_110px]">
              <Field id="eo-company" label="Company">
                <input id="eo-company" name="company" defaultValue={offer.company} maxLength={120} className={inputCls} />
              </Field>
              <Field id="eo-role" label="Role">
                <input id="eo-role" name="role" defaultValue={offer.role} maxLength={120} className={inputCls} />
              </Field>
              <Field id="eo-currency" label="Currency">
                <select id="eo-currency" name="currency" defaultValue={offer.currency} className={inputCls}>
                  {[...new Set([offer.currency, ...CURRENCIES])].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {NUM_FIELDS.map((n) => (
                <Field key={n.key} id={`eo-${n.key}`} label={n.label} hint={n.hint}>
                  <input
                    id={`eo-${n.key}`}
                    name={n.key}
                    inputMode="numeric"
                    defaultValue={offer[n.key] ?? ""}
                    placeholder={n.money ? offer.currency : undefined}
                    className={cn(inputCls, "tabular-nums")}
                  />
                </Field>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field id="eo-work_mode" label="Work mode">
                <select id="eo-work_mode" name="work_mode" defaultValue={offer.work_mode ?? ""} className={inputCls}>
                  <option value="">Not stated</option>
                  {WORK_MODES.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </Field>
              <Field id="eo-start_on" label="Start date">
                <input id="eo-start_on" name="start_on" type="date" defaultValue={offer.start_on ?? ""} className={inputCls} />
              </Field>
              <Field id="eo-decide_by" label="Decide by">
                <input id="eo-decide_by" name="decide_by" type="date" defaultValue={offer.decide_by ?? ""} className={inputCls} />
              </Field>
            </div>
            <Field id="eo-notes" label="Notes" hint="Conditions, probation, anything you want to ask about">
              <textarea
                id="eo-notes"
                name="notes"
                defaultValue={offer.notes ?? ""}
                rows={3}
                maxLength={4000}
                className="w-full resize-y rounded-lg border border-line-2 bg-white px-3 py-2 text-[14px] outline-none focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15"
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
            <MiniButton tone="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </MiniButton>
            <MiniButton type="submit" tone="solid" disabled={busy}>
              Save
            </MiniButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-[12.5px] font-medium text-fg-2">{label}</label>
      <div className="mt-1">{children}</div>
      {hint && <p className="mt-0.5 text-[11.5px] text-fg-3">{hint}</p>}
    </div>
  );
}

