"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  BellRing,
  Briefcase,
  Link2,
  Mail,
  PenLine,
  Phone,
  Plus,
  Search,
  Trash2,
  UsersRound,
} from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api/client";
import type { Contact, ContactLink, ContactTouch, LinkRole, Network } from "@/lib/api/types";
import {
  awaitingReply,
  cadenceFor,
  defaultCadence,
  groupTouches,
  networkSummary,
  nextFollowUp,
  RELATIONSHIPS,
  relationshipLabel,
  sortTouches,
  TOUCH_KINDS,
  touchLabel,
  warmth,
  WARMTH,
  type FollowUp,
  type Relationship,
  type TemplateKind,
  type TouchKind,
  type Warmth,
} from "@/lib/network/contacts";
import { formatDay, relativeDays, todayYmd, useHydrated } from "@/lib/jobs/dates";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/network/confirm";
import { DraftDialog, type DraftJob } from "@/components/network/draft-dialog";
import { Hint, MiniButton, Panel, inputCls } from "@/components/jobs/kit";
import { cn } from "@/lib/utils";

type Filter = "all" | "due" | "archived" | Relationship;

export const LINK_ROLES: { value: LinkRole; label: string }[] = [
  { value: "referrer", label: "Referrer" },
  { value: "recruiter", label: "Recruiter" },
  { value: "hiring_manager", label: "Hiring manager" },
  { value: "interviewer", label: "Interviewer" },
  { value: "other", label: "Contact" },
];
export const linkRoleLabel = (r: LinkRole) => LINK_ROLES.find((x) => x.value === r)?.label ?? r;

export const WARMTH_CLS: Record<Warmth, string> = {
  hot: "bg-mint text-fg",
  warm: "bg-sky text-fg",
  cool: "bg-butter text-fg",
  cold: "bg-paper-2 text-fg-2",
};

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter((p) => !/^(dr|mr|mrs|ms|prof)\.?$/i.test(p));
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("flex size-9 shrink-0 items-center justify-center rounded-full bg-lilac text-[12.5px] font-semibold text-fg", className)}
    >
      {initials(name)}
    </span>
  );
}

export function followUpText(f: FollowUp, today: string) {
  if (f.status === "today") return "Follow up today";
  if (f.status === "overdue") return `Follow-up due ${relativeDays(f.due, today)}`;
  return `Follow up ${relativeDays(f.due, today)}`;
}

const WIDE = "(min-width: 1024px)";
const subscribeWide = (cb: () => void) => {
  const m = window.matchMedia(WIDE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const isWide = () => window.matchMedia(WIDE).matches;

export function NetworkBoard({
  initial,
  jobs,
  myName,
  initialId,
  startNew,
}: {
  initial: Network;
  jobs: DraftJob[];
  myName: string | null;
  initialId: string | null;
  startNew: boolean;
}) {
  const router = useRouter();
  const hydrated = useHydrated();
  const today = hydrated ? todayYmd() : null;
  const [contacts, setContacts] = useState(initial.contacts);
  const [touches, setTouches] = useState(initial.touches);
  const [links, setLinks] = useState(initial.links);
  const [selected, setSelected] = useState<string | null>(initialId);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(startNew);

  const byContact = useMemo(() => groupTouches(touches), [touches]);
  const summary = useMemo(() => (today ? networkSummary(contacts, touches, today) : null), [contacts, touches, today]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contacts
      .filter((c) => (filter === "archived" ? c.archived : !c.archived))
      .filter((c) => (filter === "all" || filter === "due" || filter === "archived" ? true : c.relationship === filter))
      .filter((c) => !q || [c.name, c.company, c.title, ...(c.tags ?? [])].some((v) => v?.toLowerCase().includes(q)))
      .map((c) => {
        const list = byContact.get(c.id) ?? [];
        return {
          contact: c,
          followUp: today ? nextFollowUp(c, list, today) : null,
          warmth: today ? warmth(list, today) : null,
          waiting: today ? awaitingReply(list, today) : false,
        };
      })
      .filter((r) => filter !== "due" || (r.followUp && r.followUp.inDays <= 0))
      .sort((a, b) => {
        const ad = a.followUp?.inDays ?? 9999;
        const bd = b.followUp?.inDays ?? 9999;
        if (filter === "due" || (ad <= 0) !== (bd <= 0)) return ad - bd || a.contact.name.localeCompare(b.contact.name);
        return a.contact.name.localeCompare(b.contact.name);
      });
  }, [contacts, byContact, filter, query, today]);

  // Desktop opens the first contact; phones show the list until one is picked.
  const desktop = useSyncExternalStore(subscribeWide, isWide, () => false);
  const shownId = selected ?? (desktop ? (rows[0]?.contact.id ?? null) : null);
  const current = contacts.find((c) => c.id === shownId) ?? null;

  function select(id: string | null) {
    setSelected(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("id", id);
    else url.searchParams.delete("id");
    url.searchParams.delete("new");
    window.history.replaceState(null, "", url);
  }

  async function create(values: Partial<Contact> & { name: string }) {
    const row = await api<Contact>("/api/contacts", { method: "POST", json: values });
    setContacts((list) => [...list, row]);
    setFilter("all");
    select(row.id);
    return row;
  }

  const counts = useMemo(() => {
    const live = contacts.filter((c) => !c.archived);
    const out: Record<string, number> = { all: live.length, archived: contacts.length - live.length };
    for (const r of RELATIONSHIPS) out[r.value] = live.filter((c) => c.relationship === r.value).length;
    return out;
  }, [contacts]);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <section aria-label="Network at a glance" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="People" value={summary?.contacts ?? contacts.filter((c) => !c.archived).length} />
        <Stat label="Due a follow-up" value={summary?.due ?? "–"} tone={summary?.due ? "warn" : undefined} />
        <Stat label="Conversations, last 7 days" value={summary?.touchesThisWeek ?? "–"} />
        <Stat
          label="Replied, of those you messaged"
          value={summary?.replyRate == null ? "–" : `${Math.round(summary.replyRate * 100)}%`}
          hint={summary?.replyRate == null ? "Log a message to start" : undefined}
        />
      </section>

      {contacts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-2 bg-white/60 px-6 py-14 text-center">
          <UsersRound className="mx-auto size-6 text-fg-3" />
          <p className="mt-3 text-[15px] font-medium">Start with five people</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-fg-2">
            A recruiter you have spoken to, a lecturer, a friend in the industry, someone from a careers fair. Sparr reminds you when to get back in touch, so nobody goes cold.
          </p>
          <MiniButton tone="solid" className="mt-5" onClick={() => setAdding(true)}>
            <Plus /> Add a contact
          </MiniButton>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <div className={cn("min-w-0", current && "hidden lg:block")}>
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-3" aria-hidden />
                <label htmlFor="network-search" className="sr-only">Search people</label>
                <input
                  id="network-search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, company, tag"
                  className={cn(inputCls, "pl-9")}
                />
              </div>
              <MiniButton tone="solid" onClick={() => setAdding(true)} aria-label="Add a contact">
                <Plus /> <span className="hidden sm:inline">Add</span>
              </MiniButton>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Filter people">
              <Chip on={filter === "all"} onClick={() => setFilter("all")} count={counts.all}>Everyone</Chip>
              <Chip on={filter === "due"} onClick={() => setFilter("due")} count={summary?.due}>Due</Chip>
              {RELATIONSHIPS.filter((r) => counts[r.value]).map((r) => (
                <Chip key={r.value} on={filter === r.value} onClick={() => setFilter(r.value)} count={counts[r.value]}>
                  {r.label}
                </Chip>
              ))}
              {counts.archived > 0 && (
                <Chip on={filter === "archived"} onClick={() => setFilter("archived")} count={counts.archived}>Archived</Chip>
              )}
            </div>
            <nav aria-label="People" className="mt-3">
              <ul className="grid grid-cols-1 gap-1.5">
                {rows.map(({ contact: c, followUp, warmth: w, waiting }) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => select(c.id)}
                      aria-current={c.id === shownId ? "true" : undefined}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20",
                        c.id === shownId ? "border-fg bg-white shadow-[0_1px_2px_rgb(23_21_18/0.06)]" : "border-line bg-white/70 hover:bg-white",
                      )}
                    >
                      <Avatar name={c.name} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-[14px] font-medium">{c.name}</span>
                          {w && <span className={cn("shrink-0 rounded-full px-1.5 py-px text-[10.5px] font-medium", WARMTH_CLS[w])}>{WARMTH[w].label}</span>}
                        </span>
                        <span className="block truncate text-[12.5px] text-fg-3">
                          {[c.title, c.company].filter(Boolean).join(" · ") || relationshipLabel(c.relationship)}
                        </span>
                        {today && followUp && followUp.inDays <= 7 && (
                          <span className={cn("mt-0.5 block truncate text-[12px]", followUp.inDays < 0 ? "text-[#b4233c]" : followUp.inDays === 0 ? "text-[#9a6700]" : "text-fg-3")}>
                            {waiting && followUp.inDays <= 0 ? "Awaiting reply · " : ""}
                            {followUpText(followUp, today)}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
                {rows.length === 0 && <Hint>{filter === "due" ? "Nobody is due. Nice." : "No one matches."}</Hint>}
              </ul>
            </nav>
          </div>

          {current ? (
            <ContactDetail
              key={current.id}
              contact={current}
              touches={byContact.get(current.id) ?? []}
              links={links.filter((l) => l.contact_id === current.id)}
              jobs={jobs}
              myName={myName}
              today={today}
              onBack={() => select(null)}
              onSaved={(row) => setContacts((list) => list.map((c) => (c.id === row.id ? row : c)))}
              onTouch={(t, contact) => {
                setTouches((list) => [t, ...list]);
                if (contact) setContacts((list) => list.map((c) => (c.id === contact.id ? contact : c)));
              }}
              onTouchDeleted={(id) => setTouches((list) => list.filter((t) => t.id !== id))}
              onDeleted={() => {
                setContacts((list) => list.filter((c) => c.id !== current.id));
                setTouches((list) => list.filter((t) => t.contact_id !== current.id));
                setLinks((list) => list.filter((l) => l.contact_id !== current.id));
                select(null);
                router.refresh();
              }}
            />
          ) : (
            <div className="hidden lg:block">
              <Hint>Pick someone to see your history with them.</Hint>
            </div>
          )}
        </div>
      )}

      <NewContactDialog
        open={adding}
        onOpenChange={setAdding}
        onCreate={async (v) => {
          try {
            await create(v);
            setAdding(false);
          } catch (e) {
            toast.error("Couldn't add the contact", { description: e instanceof ApiError ? e.message : undefined });
          }
        }}
      />
    </div>
  );
}

function Stat({ label, value, hint, tone }: { label: string; value: React.ReactNode; hint?: string; tone?: "warn" }) {
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-white px-4 py-3.5">
      <p className="truncate text-[12.5px] text-fg-3">{label}</p>
      <p className={cn("mt-1 text-[22px] font-semibold tracking-[-0.02em] tabular-nums", tone === "warn" && "text-[#9a6700]")}>{value}</p>
      {hint && <p className="truncate text-[12px] text-fg-3">{hint}</p>}
    </div>
  );
}

function Chip({ on, onClick, count, children }: { on: boolean; onClick: () => void; count?: number; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12.5px] outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20",
        on ? "border-fg bg-fg text-white" : "border-line-2 bg-white text-fg-2 hover:bg-paper",
      )}
    >
      {children}
      {count != null && <span className={cn("tabular-nums", on ? "text-white/70" : "text-fg-3")}>{count}</span>}
    </button>
  );
}

// ── Detail ──────────────────────────────────────────────────────────────────

function ContactDetail({
  contact,
  touches,
  links,
  jobs,
  myName,
  today,
  onBack,
  onSaved,
  onTouch,
  onTouchDeleted,
  onDeleted,
}: {
  contact: Contact;
  touches: ContactTouch[];
  links: ContactLink[];
  jobs: DraftJob[];
  myName: string | null;
  today: string | null;
  onBack: () => void;
  onSaved: (row: Contact) => void;
  onTouch: (t: ContactTouch, contact?: Contact) => void;
  onTouchDeleted: (id: string) => void;
  onDeleted: () => void;
}) {
  const [draftOpen, setDraftOpen] = useState(false);
  const [draftKind, setDraftKind] = useState<TemplateKind>("intro");
  const [confirming, setConfirming] = useState(false);
  const followUp = today ? nextFollowUp(contact, touches, today) : null;
  const w = today ? warmth(touches, today) : null;
  const history = sortTouches(touches);
  const linkedJobs = links.map((l) => ({ link: l, job: jobs.find((j) => j.id === l.application_id) })).filter((x) => x.job);

  async function save(values: Partial<Contact>) {
    try {
      const row = await api<Contact>(`/api/contacts/${contact.id}`, { method: "PATCH", json: values });
      onSaved(row);
      return row;
    } catch (e) {
      toast.error("Couldn't save", { description: e instanceof ApiError ? e.message : undefined });
      return null;
    }
  }

  async function logTouch(input: {
    kind: TouchKind;
    direction: "out" | "in" | null;
    summary: string;
    occurs_on: string;
    application_id: string | null;
  }) {
    try {
      const t = await api<ContactTouch>(`/api/contacts/${contact.id}/touches`, {
        method: "POST",
        json: { ...input, direction: input.direction ?? undefined, application_id: input.application_id ?? undefined },
      });
      const fresh = await api<{ contact: Contact }>(`/api/contacts/${contact.id}`);
      onTouch(t, fresh.contact);
      toast.success(input.kind === "note" ? "Note added" : "Logged");
      return true;
    } catch (e) {
      toast.error("Couldn't log that", { description: e instanceof ApiError ? e.message : undefined });
      return false;
    }
  }

  async function removeTouch(id: string) {
    try {
      await api(`/api/contacts/${contact.id}/touches/${id}`, { method: "DELETE" });
      onTouchDeleted(id);
    } catch {
      toast.error("Couldn't delete that entry");
    }
  }

  async function remove() {
    try {
      await api(`/api/contacts/${contact.id}`, { method: "DELETE" });
      toast.success(`${contact.name} deleted`);
      onDeleted();
    } catch {
      toast.error("Couldn't delete the contact");
    }
  }

  const suggested: TemplateKind = !history.length
    ? "intro"
    : followUp && followUp.inDays <= 0 && history[0]?.direction === "out"
      ? "follow_up"
      : w === "cold" || w === "cool"
        ? "reconnect"
        : "informational";

  return (
    <div className="min-w-0 space-y-5">
      <section aria-labelledby="contact-name-label" className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <button type="button" onClick={onBack} className="mb-3 text-[13px] text-fg-3 hover:text-fg lg:hidden">
          ← All people
        </button>
        <div className="flex flex-wrap items-start gap-3">
          <Avatar name={contact.name} className="size-12 text-[15px]" />
          <div className="min-w-0 flex-1">
            <label id="contact-name-label" htmlFor="contact-name" className="sr-only">Name</label>
            <BlurInput
              id="contact-name"
              value={contact.name}
              onCommit={(v) => (v.trim() ? save({ name: v }) : null)}
              className="w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-[20px] font-semibold tracking-[-0.02em] outline-none hover:bg-paper-2 focus-visible:border-brand focus-visible:bg-white"
            />
            <p className="px-1 text-[13.5px] text-fg-2">
              {[contact.title, contact.company].filter(Boolean).join(" · ") || "Add their role and company below"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 px-1">
              <span className="rounded-full bg-paper-2 px-2 py-0.5 text-[12px] text-fg-2">{relationshipLabel(contact.relationship)}</span>
              {w && (
                <span className={cn("rounded-full px-2 py-0.5 text-[12px] font-medium", WARMTH_CLS[w])} title={WARMTH[w].why}>
                  {WARMTH[w].label}
                  <span className="sr-only">: {WARMTH[w].why}</span>
                </span>
              )}
              {contact.archived && <span className="rounded-full bg-paper-2 px-2 py-0.5 text-[12px] text-fg-3">Archived</span>}
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <MiniButton
              tone="solid"
              onClick={() => {
                setDraftKind(suggested);
                setDraftOpen(true);
              }}
            >
              <PenLine /> Write
            </MiniButton>
            <MiniButton
              tone="outline"
              onClick={() => save({ archived: !contact.archived })}
              aria-label={contact.archived ? "Restore contact" : "Archive contact"}
            >
              {contact.archived ? <ArchiveRestore /> : <Archive />}
            </MiniButton>
            <MiniButton onClick={() => setConfirming(true)} aria-label="Delete contact">
              <Trash2 />
            </MiniButton>
          </div>
        </div>

        {followUp && today && (
          <div
            className={cn(
              "mt-4 flex flex-wrap items-center gap-3 rounded-xl px-4 py-3 text-[13.5px]",
              followUp.inDays < 0 ? "bg-[#fdecef]" : followUp.inDays === 0 ? "bg-butter" : "bg-paper",
            )}
          >
            <BellRing className="size-4 shrink-0 text-fg-2" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="font-medium">{followUpText(followUp, today)}</span>
              <span className="text-fg-2"> · {followUp.reason}</span>
            </span>
            <label htmlFor="follow-up-on" className="sr-only">Follow-up date</label>
            <input
              id="follow-up-on"
              type="date"
              value={contact.follow_up_on ?? ""}
              onChange={(e) => save({ follow_up_on: e.target.value || null })}
              className="h-8 rounded-lg border border-line-2 bg-white px-2 text-[13px]"
            />
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          <Panel title="Log a conversation" icon={PenLine} id="log-touch">
            <TouchForm key={contact.id} jobs={jobs} today={today} onSubmit={logTouch} />
          </Panel>
          <Panel title="History" id="contact-history">
            {history.length === 0 ? (
              <Hint>Nothing logged yet. Log your first message above, or write one with “Write”.</Hint>
            ) : (
              <ol className="relative space-y-4 border-l border-line pl-5">
                {history.map((t) => {
                  const job = jobs.find((j) => j.id === t.application_id);
                  return (
                    <li key={t.id} className="group relative">
                      <span
                        aria-hidden
                        className={cn(
                          "absolute -left-[25px] top-1.5 size-2.5 rounded-full ring-4 ring-white",
                          t.kind === "note" ? "bg-line-2" : t.direction === "in" ? "bg-[#1f7a4d]" : "bg-brand",
                        )}
                      />
                      <div className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
                        <span className="font-medium">{touchLabel(t.kind)}</span>
                        {t.direction && <span className="text-fg-3">{t.direction === "in" ? "from them" : "from you"}</span>}
                        <span className="text-fg-3">· {formatDay(t.occurs_on, { day: "numeric", month: "short", year: "numeric" })}</span>
                        {job && (
                          <Link href={`/dashboard/applications/${job.id}`} className="truncate text-fg-3 underline-offset-2 hover:text-fg hover:underline">
                            · {job.company}
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => removeTouch(t.id)}
                          className="ml-auto text-[12px] text-fg-3 opacity-0 transition-opacity hover:text-[#b4233c] focus-visible:opacity-100 group-hover:opacity-100"
                        >
                          Delete<span className="sr-only"> this entry</span>
                        </button>
                      </div>
                      {t.summary && <p className="mt-0.5 whitespace-pre-line text-[13.5px] text-fg-2">{t.summary}</p>}
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>
        </div>

        <div className="min-w-0 space-y-5">
          <Panel title="Details" id="contact-details">
            <DetailsForm contact={contact} onSave={save} />
          </Panel>
          <Panel title="Jobs" icon={Briefcase} id="contact-jobs">
            {linkedJobs.length === 0 ? (
              <p className="text-[13px] text-fg-3">Add them to a job from its page, under People.</p>
            ) : (
              <ul className="space-y-2">
                {linkedJobs.map(({ link, job }) => (
                  <li key={link.application_id}>
                    <Link href={`/dashboard/applications/${job!.id}#people`} className="block rounded-lg px-2 py-1.5 hover:bg-paper">
                      <span className="block truncate text-[13.5px] font-medium">{job!.role}</span>
                      <span className="block truncate text-[12.5px] text-fg-3">{job!.company} · {linkRoleLabel(link.role)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <DraftDialog
        open={draftOpen}
        onOpenChange={setDraftOpen}
        contact={contact}
        myName={myName}
        jobs={jobs}
        initialKind={draftKind}
        initialJobId={linkedJobs[0]?.job?.id ?? null}
        onLogged={async (v) => {
          await logTouch({ ...v, direction: "out", occurs_on: today ?? todayYmd() });
        }}
      />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete ${contact.name}?`}
        description="Their history and job links go too. Archive instead if you might talk again."
        confirmLabel="Delete"
        onConfirm={remove}
      />
    </div>
  );
}

function TouchForm({
  jobs,
  today,
  onSubmit,
}: {
  jobs: DraftJob[];
  today: string | null;
  onSubmit: (v: { kind: TouchKind; direction: "out" | "in" | null; summary: string; occurs_on: string; application_id: string | null }) => Promise<boolean>;
}) {
  const [kind, setKind] = useState<TouchKind>("message");
  const [direction, setDirection] = useState<"out" | "in">("out");
  const [summary, setSummary] = useState("");
  const [date, setDate] = useState("");
  const [jobId, setJobId] = useState("");
  const [busy, setBusy] = useState(false);
  const isNote = kind === "note";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const ok = await onSubmit({
      kind,
      direction: isNote ? null : direction,
      summary: summary.trim(),
      occurs_on: date || today || todayYmd(),
      application_id: jobId || null,
    });
    setBusy(false);
    if (ok) {
      setSummary("");
      setDate("");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="What happened">
        {TOUCH_KINDS.map((k) => (
          <button
            key={k.value}
            type="button"
            role="radio"
            aria-checked={kind === k.value}
            onClick={() => setKind(k.value)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-[12.5px] outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20",
              kind === k.value ? "border-fg bg-fg text-white" : "border-line-2 bg-white text-fg-2 hover:bg-paper",
            )}
          >
            {k.label}
          </button>
        ))}
      </div>
      <label htmlFor="touch-summary" className="sr-only">Summary</label>
      <textarea
        id="touch-summary"
        value={summary}
        onChange={(e) => setSummary(e.target.value)}
        rows={2}
        maxLength={2000}
        placeholder={isNote ? "Something to remember about them" : "What was said, and anything you promised to do"}
        className="w-full resize-y rounded-lg border border-line-2 bg-white px-3 py-2 text-[14px] outline-none placeholder:text-fg-3 focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15"
      />
      <div className="flex flex-wrap items-end gap-2">
        {!isNote && (
          <div className="inline-flex rounded-full border border-line-2 bg-white p-0.5" role="radiogroup" aria-label="Who reached out">
            {(["out", "in"] as const).map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={direction === d}
                onClick={() => setDirection(d)}
                className={cn(
                  "rounded-full px-3 py-1 text-[12.5px] outline-none focus-visible:ring-4 focus-visible:ring-brand/20",
                  direction === d ? "bg-fg text-white" : "text-fg-2 hover:bg-paper",
                )}
              >
                {d === "out" ? "I reached out" : "They replied"}
              </button>
            ))}
          </div>
        )}
        <div>
          <label htmlFor="touch-date" className="sr-only">Date</label>
          <input id="touch-date" type="date" value={date || today || ""} onChange={(e) => setDate(e.target.value)} className="h-8 rounded-lg border border-line-2 bg-white px-2 text-[13px]" />
        </div>
        {jobs.length > 0 && (
          <div className="min-w-0 flex-1 sm:max-w-[220px]">
            <label htmlFor="touch-job" className="sr-only">About a job</label>
            <select id="touch-job" value={jobId} onChange={(e) => setJobId(e.target.value)} className="h-8 w-full rounded-lg border border-line-2 bg-white px-2 text-[13px]">
              <option value="">No specific job</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>{j.company} · {j.role}</option>
              ))}
            </select>
          </div>
        )}
        <MiniButton type="submit" tone="solid" className="ml-auto" disabled={busy}>
          {isNote ? "Add note" : "Log it"}
        </MiniButton>
      </div>
    </form>
  );
}

function DetailsForm({ contact, onSave }: { contact: Contact; onSave: (v: Partial<Contact>) => Promise<Contact | null> }) {
  const field = (key: "title" | "company" | "email" | "phone" | "linkedin_url" | "how_met", label: string, icon?: React.ReactNode, type = "text") => (
    <div>
      <label htmlFor={`c-${key}`} className="flex items-center gap-1.5 text-[12.5px] font-medium text-fg-2">
        {icon}
        {label}
      </label>
      <BlurInput
        id={`c-${key}`}
        type={type}
        value={contact[key] ?? ""}
        onCommit={(v) => onSave({ [key]: v.trim() || null })}
        className={cn(inputCls, "mt-1 h-8")}
      />
    </div>
  );
  const cadence = cadenceFor(contact);
  return (
    <div className="space-y-3">
      {field("title", "Role")}
      {field("company", "Company")}
      <div>
        <label htmlFor="c-relationship" className="text-[12.5px] font-medium text-fg-2">Relationship</label>
        <select
          id="c-relationship"
          value={contact.relationship}
          onChange={(e) => onSave({ relationship: e.target.value as Relationship })}
          className={cn(inputCls, "mt-1 h-8")}
        >
          {RELATIONSHIPS.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="c-cadence" className="text-[12.5px] font-medium text-fg-2">Keep in touch every</label>
        <select
          id="c-cadence"
          value={contact.cadence_days ?? ""}
          onChange={(e) => onSave({ cadence_days: e.target.value ? Number(e.target.value) : null })}
          className={cn(inputCls, "mt-1 h-8")}
        >
          <option value="">{defaultCadence(contact.relationship)} days (default for {relationshipLabel(contact.relationship).toLowerCase()})</option>
          {[3, 7, 14, 21, 30, 45, 60, 90].map((d) => (
            <option key={d} value={d}>{d} days</option>
          ))}
        </select>
        <p className="mt-1 text-[12px] text-fg-3">{RELATIONSHIPS.find((r) => r.value === contact.relationship)?.hint}. Now every {cadence} days.</p>
      </div>
      {field("email", "Email", <Mail className="size-3.5" aria-hidden />, "email")}
      {field("phone", "Phone", <Phone className="size-3.5" aria-hidden />, "tel")}
      {field("linkedin_url", "Profile link", <Link2 className="size-3.5" aria-hidden />, "url")}
      {field("how_met", "How you met")}
      <div>
        <label htmlFor="c-notes" className="text-[12.5px] font-medium text-fg-2">Notes</label>
        <BlurTextarea id="c-notes" value={contact.notes ?? ""} onCommit={(v) => onSave({ notes: v.trim() || null })} />
      </div>
      <div>
        <label htmlFor="c-tags" className="text-[12.5px] font-medium text-fg-2">Tags</label>
        <BlurInput
          id="c-tags"
          value={(contact.tags ?? []).join(", ")}
          placeholder="comma, separated"
          onCommit={(v) => onSave({ tags: v.split(",").map((t) => t.trim()).filter(Boolean) })}
          className={cn(inputCls, "mt-1 h-8")}
        />
      </div>
    </div>
  );
}

/** An input that saves on blur or Enter, and resets when the saved value changes. */
function BlurInput({
  value,
  onCommit,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & { value: string; onCommit: (v: string) => unknown }) {
  const [v, setV] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setV(value);
  }
  return (
    <input
      {...props}
      value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => v !== value && onCommit(v)}
      onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
    />
  );
}

function BlurTextarea({ id, value, onCommit }: { id: string; value: string; onCommit: (v: string) => unknown }) {
  const [v, setV] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setV(value);
  }
  return (
    <textarea
      id={id}
      value={v}
      rows={3}
      maxLength={4000}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => v !== value && onCommit(v)}
      className="mt-1 w-full resize-y rounded-lg border border-line-2 bg-white px-3 py-2 text-[13.5px] outline-none focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15"
    />
  );
}

// ── New contact ─────────────────────────────────────────────────────────────

export function NewContactDialog({
  open,
  onOpenChange,
  onCreate,
  defaults,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreate: (v: { name: string; company?: string; title?: string; relationship: Relationship; email?: string }) => Promise<void>;
  defaults?: { company?: string | null; relationship?: Relationship };
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <NewContactForm onCreate={onCreate} defaults={defaults} />
      </DialogContent>
    </Dialog>
  );
}

function NewContactForm({
  onCreate,
  defaults,
}: {
  onCreate: (v: { name: string; company?: string; title?: string; relationship: Relationship; email?: string }) => Promise<void>;
  defaults?: { company?: string | null; relationship?: Relationship };
}) {
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "").trim() || undefined;
    const name = s("name");
    if (!name) return;
    setBusy(true);
    await onCreate({ name, company: s("company"), title: s("title"), email: s("email"), relationship: (s("relationship") ?? "other") as Relationship });
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <DialogTitle className="text-lg">Add a contact</DialogTitle>
      <DialogDescription className="text-fg-3">Only what you know. You can add the rest later.</DialogDescription>
      <div>
        <label htmlFor="nc-name" className="text-[12.5px] font-medium text-fg-2">Name</label>
        <input id="nc-name" name="name" required maxLength={120} autoFocus className={cn(inputCls, "mt-1")} />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="nc-company" className="text-[12.5px] font-medium text-fg-2">Company</label>
          <input id="nc-company" name="company" defaultValue={defaults?.company ?? ""} maxLength={120} className={cn(inputCls, "mt-1")} />
        </div>
        <div>
          <label htmlFor="nc-title" className="text-[12.5px] font-medium text-fg-2">Role</label>
          <input id="nc-title" name="title" maxLength={120} className={cn(inputCls, "mt-1")} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="nc-relationship" className="text-[12.5px] font-medium text-fg-2">Relationship</label>
          <select id="nc-relationship" name="relationship" defaultValue={defaults?.relationship ?? "other"} className={cn(inputCls, "mt-1")}>
            {RELATIONSHIPS.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="nc-email" className="text-[12.5px] font-medium text-fg-2">Email</label>
          <input id="nc-email" name="email" type="email" maxLength={200} className={cn(inputCls, "mt-1")} />
        </div>
      </div>
      <div className="flex justify-end pt-1">
        <MiniButton type="submit" tone="solid" disabled={busy}>
          <Plus /> Add contact
        </MiniButton>
      </div>
    </form>
  );
}
