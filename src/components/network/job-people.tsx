"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PenLine, Plus, UsersRound, X } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api/client";
import type { Contact, ContactLink, ContactTouch, LinkRole, Network } from "@/lib/api/types";
import { groupTouches, nextFollowUp, type TemplateKind } from "@/lib/network/contacts";
import { todayYmd, useHydrated } from "@/lib/jobs/dates";
import { Panel, inputCls } from "@/components/jobs/kit";
import { DraftDialog } from "@/components/network/draft-dialog";
import { Avatar, followUpText, LINK_ROLES, linkRoleLabel, NewContactDialog } from "@/components/network/network-board";
import { cn } from "@/lib/utils";

const DRAFT_FOR: Record<LinkRole, TemplateKind> = {
  referrer: "referral",
  recruiter: "follow_up",
  hiring_manager: "thank_you",
  interviewer: "thank_you",
  other: "informational",
};

/** The people on a job: who referred you, who is recruiting, who interviewed you. */
export function PeoplePanel({
  job,
  network,
  myName,
}: {
  job: { id: string; company: string; role: string };
  network: Network;
  myName: string | null;
}) {
  const hydrated = useHydrated();
  const today = hydrated ? todayYmd() : null;
  const [contacts, setContacts] = useState(network.contacts);
  const [links, setLinks] = useState(network.links.filter((l) => l.application_id === job.id));
  const [touches, setTouches] = useState(network.touches);
  const [pick, setPick] = useState("");
  const [role, setRole] = useState<LinkRole>("other");
  const [adding, setAdding] = useState(false);
  const [writing, setWriting] = useState<{ contact: Contact; kind: TemplateKind } | null>(null);
  const byContact = useMemo(() => groupTouches(touches), [touches]);

  const people = links
    .map((l) => ({ link: l, contact: contacts.find((c) => c.id === l.contact_id) }))
    .filter((p): p is { link: ContactLink; contact: Contact } => !!p.contact);
  const available = contacts
    .filter((c) => !c.archived && !links.some((l) => l.contact_id === c.id))
    .sort((a, b) => Number(b.company === job.company) - Number(a.company === job.company) || a.name.localeCompare(b.name));

  async function link(contactId: string, r: LinkRole) {
    try {
      const row = await api<ContactLink>(`/api/applications/${job.id}/contacts`, {
        method: "POST",
        json: { contact_id: contactId, role: r },
      });
      setLinks((list) => [...list.filter((l) => l.contact_id !== contactId), row]);
      setPick("");
    } catch (e) {
      toast.error("Couldn't add them to this job", { description: e instanceof ApiError ? e.message : undefined });
    }
  }

  async function unlink(contactId: string) {
    const before = links;
    setLinks((list) => list.filter((l) => l.contact_id !== contactId));
    try {
      await api(`/api/applications/${job.id}/contacts/${contactId}`, { method: "DELETE" });
    } catch {
      setLinks(before);
      toast.error("Couldn't remove them");
    }
  }

  return (
    <Panel
      title="People"
      icon={UsersRound}
      id="people"
      action={
        <Link href="/dashboard/network" className="text-xs text-fg-3 hover:text-fg">
          Network
        </Link>
      }
    >
      {people.length === 0 ? (
        <p className="text-[13px] text-fg-3">
          Who do you know here? A referrer, the recruiter, the people who interview you. Sparr reminds you to follow up with each.
        </p>
      ) : (
        <ul className="space-y-1">
          {people.map(({ link: l, contact: c }) => {
            const f = today ? nextFollowUp(c, byContact.get(c.id) ?? [], today) : null;
            return (
              <li key={c.id} className="group flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 hover:bg-paper">
                <Avatar name={c.name} className="size-8 text-[11.5px]" />
                <Link href={`/dashboard/network?id=${c.id}`} className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium">{c.name}</span>
                  <span className="block truncate text-[12px] text-fg-3">
                    {linkRoleLabel(l.role)}
                    {f && today && f.inDays <= 3 ? (
                      <span className={cn(f.inDays < 0 ? "text-[#b4233c]" : "text-[#9a6700]")}> · {followUpText(f, today)}</span>
                    ) : null}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setWriting({ contact: c, kind: DRAFT_FOR[l.role] })}
                  className="rounded-md p-1.5 text-fg-3 outline-none hover:bg-white hover:text-fg focus-visible:ring-4 focus-visible:ring-brand/20"
                  aria-label={`Write to ${c.name}`}
                >
                  <PenLine className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => unlink(c.id)}
                  className="rounded-md p-1.5 text-fg-3 outline-none hover:bg-white hover:text-fg focus-visible:ring-4 focus-visible:ring-brand/20"
                  aria-label={`Remove ${c.name} from this job`}
                >
                  <X className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-3 space-y-2 border-t border-line pt-3">
        {available.length > 0 && (
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <label htmlFor="people-pick" className="sr-only">Add someone from your network</label>
            <select id="people-pick" value={pick} onChange={(e) => setPick(e.target.value)} className={cn(inputCls, "col-span-2 h-8 text-[13px]")}>
              <option value="">Add from your network…</option>
              {available.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}{c.company ? ` · ${c.company}` : ""}
                </option>
              ))}
            </select>
            <label htmlFor="people-role" className="sr-only">Their part in this job</label>
            <select id="people-role" value={role} onChange={(e) => setRole(e.target.value as LinkRole)} className={cn(inputCls, "h-8 text-[13px]")}>
              {LINK_ROLES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={!pick}
              onClick={() => link(pick, role)}
              className="inline-flex h-8 shrink-0 items-center rounded-full bg-fg px-3 text-[13px] font-medium text-white hover:bg-black disabled:opacity-40"
            >
              Add
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex items-center gap-1.5 text-[13px] text-fg-2 hover:text-fg [&_svg]:size-3.5"
        >
          <Plus /> New contact at {job.company}
        </button>
      </div>

      <NewContactDialog
        open={adding}
        onOpenChange={setAdding}
        defaults={{ company: job.company }}
        onCreate={async (v) => {
          try {
            const c = await api<Contact>("/api/contacts", { method: "POST", json: v });
            setContacts((list) => [...list, c]);
            const r: LinkRole = v.relationship === "recruiter" ? "recruiter" : v.relationship === "hiring_manager" ? "hiring_manager" : v.relationship === "referral" ? "referrer" : "other";
            await link(c.id, r);
            setAdding(false);
          } catch (e) {
            toast.error("Couldn't add the contact", { description: e instanceof ApiError ? e.message : undefined });
          }
        }}
      />
      {writing && (
        <DraftDialog
          open
          onOpenChange={(v) => !v && setWriting(null)}
          contact={writing.contact}
          myName={myName}
          jobs={[job]}
          initialKind={writing.kind}
          initialJobId={job.id}
          onLogged={async (v) => {
            try {
              const t = await api<ContactTouch>(`/api/contacts/${writing.contact.id}/touches`, {
                method: "POST",
                json: { kind: v.kind, direction: "out", summary: v.summary, application_id: job.id },
              });
              setTouches((list) => [t, ...list]);
              toast.success("Logged");
            } catch (e) {
              toast.error("Couldn't log that", { description: e instanceof ApiError ? e.message : undefined });
            }
          }}
        />
      )}
    </Panel>
  );
}
