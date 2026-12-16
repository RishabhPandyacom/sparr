"use client";

import { useState } from "react";
import { ExternalLink, Plus, Trash2, X } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import type { AppStatus, Application } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ActionButton, FormBanner, FormField } from "@/components/plan/form-kit";
import { cn } from "@/lib/utils";

const COLUMNS: { status: AppStatus; label: string; dot: string }[] = [
  { status: "wishlist", label: "Wishlist", dot: "bg-line-2" },
  { status: "applied", label: "Applied", dot: "bg-[#8f7cf8]" },
  { status: "interviewing", label: "Interviewing", dot: "bg-brand" },
  { status: "offer", label: "Offer", dot: "bg-[#1a7f4b]" },
  { status: "rejected", label: "Rejected", dot: "bg-[#d92d4b]" },
];

const blank = { company: "", role: "", status: "wishlist" as AppStatus, job_url: "", location: "", notes: "" };

export function ApplicationsBoard({ initial, startOpen = false }: { initial: Application[]; startOpen?: boolean }) {
  const [apps, setApps] = useState<Application[]>(initial);
  const [open, setOpen] = useState(startOpen);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<AppStatus | null>(null);

  function drop(status: AppStatus) {
    const app = apps.find((a) => a.id === dragId);
    setDragId(null);
    setOverCol(null);
    if (app && app.status !== status) void move(app, status);
  }

  function check() {
    const e: Record<string, string> = {};
    if (!form.company.trim()) e.company = "Which company is it?";
    if (!form.role.trim()) e.role = "What is the role called?";
    if (form.job_url && !/^https?:\/\//.test(form.job_url)) e.job_url = "Link must start with http:// or https://";
    return e;
  }

  async function add(ev: React.FormEvent) {
    ev.preventDefault();
    const e = check();
    setErrors(e);
    if (Object.keys(e).length) return;
    setPending(true);
    setBanner(null);
    try {
      const created = await api<Application>("/api/applications", {
        method: "POST",
        json: {
          company: form.company.trim(),
          role: form.role.trim(),
          status: form.status,
          job_url: form.job_url.trim() || null,
          location: form.location.trim() || null,
          notes: form.notes.trim() || null,
        },
      });
      setApps((a) => [created, ...a]);
      setForm(blank);
      setOpen(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields);
        setBanner(err.message);
      } else setBanner("Could not save. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function move(app: Application, status: AppStatus) {
    const previous = apps;
    setListError(null);
    setApps((list) => list.map((a) => (a.id === app.id ? { ...a, status } : a)));
    try {
      await api(`/api/applications/${app.id}`, { method: "PATCH", json: { status } });
    } catch (err) {
      setApps(previous);
      setListError(err instanceof ApiError ? err.message : "Could not move that application.");
    }
  }

  async function remove(app: Application) {
    const previous = apps;
    setApps((list) => list.filter((a) => a.id !== app.id));
    try {
      await api(`/api/applications/${app.id}`, { method: "DELETE" });
    } catch (err) {
      setApps(previous);
      setListError(err instanceof ApiError ? err.message : "Could not delete that application.");
    }
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-3">
        <p className="text-sm text-fg-3">{apps.length} tracked · drag a card or use its stage menu to move it</p>
        <Button onClick={() => setOpen((o) => !o)} variant={open ? "outline" : "default"}>
          {open ? <><X /> Close</> : <><Plus /> Add application</>}
        </Button>
      </div>

      {open && (
        <form onSubmit={add} noValidate className="mb-8 grid gap-4 rounded-2xl border border-line bg-white p-5 shadow-soft sm:grid-cols-2">
          <FormField id="company" label="Company" error={errors.company}>
            <Input id="company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} maxLength={120} aria-invalid={!!errors.company} />
          </FormField>
          <FormField id="role" label="Role" error={errors.role}>
            <Input id="role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} maxLength={120} aria-invalid={!!errors.role} />
          </FormField>
          <FormField id="status" label="Stage">
            <select id="status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as AppStatus })} className="h-10 w-full rounded-xl border border-line-2 bg-white px-3 text-[15px] shadow-[0_1px_2px_rgb(23_21_18/0.04)] outline-none focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15">
              {COLUMNS.map((c) => <option key={c.status} value={c.status}>{c.label}</option>)}
            </select>
          </FormField>
          <FormField id="location" label="Location" optional>
            <Input id="location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} maxLength={120} />
          </FormField>
          <div className="sm:col-span-2">
            <FormField id="job_url" label="Job link" optional error={errors.job_url}>
              <Input id="job_url" value={form.job_url} onChange={(e) => setForm({ ...form, job_url: e.target.value })} placeholder="https://" aria-invalid={!!errors.job_url} />
            </FormField>
          </div>
          <div className="sm:col-span-2">
            <FormField id="notes" label="Notes" optional>
              <Textarea id="notes" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} maxLength={2000} />
            </FormField>
          </div>
          {banner && <div className="sm:col-span-2"><FormBanner tone="error">{banner}</FormBanner></div>}
          <div className="flex justify-end sm:col-span-2">
            <ActionButton type="submit" pending={pending}>Save application</ActionButton>
          </div>
        </form>
      )}

      {listError && <div className="mb-4"><FormBanner tone="error">{listError}</FormBanner></div>}

      {apps.length === 0 && !open ? (
        <div className="rounded-2xl border border-dashed border-line-2 bg-white/60 p-12 text-center">
          <h2 className="text-lg font-semibold tracking-[-0.01em]">Nothing tracked yet</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-fg-2">Add the first role you are interested in, then drag it from column to column as things move.</p>
        </div>
      ) : (
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-5 lg:overflow-visible">
          {COLUMNS.map((col) => {
            const items = apps.filter((a) => a.status === col.status);
            return (
              <section
                key={col.status}
                aria-label={col.label}
                onDragOver={(e) => {
                  if (!dragId) return;
                  e.preventDefault();
                  if (overCol !== col.status) setOverCol(col.status);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverCol(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  drop(col.status);
                }}
                className={cn(
                  "min-h-40 w-[260px] shrink-0 snap-start rounded-2xl bg-paper-2/70 p-2 transition-colors lg:w-auto",
                  overCol === col.status && "bg-brand-soft ring-2 ring-brand/30",
                )}
              >
                <h2 className="mb-2 flex items-center gap-2 px-1.5 pt-1 text-[13px] font-medium text-fg-2">
                  <span className={cn("size-2 rounded-full", col.dot)} aria-hidden />
                  {col.label}
                  <span className="ml-auto text-xs tabular-nums text-fg-3">{items.length}</span>
                </h2>
                <ul className="grid gap-2">
                  {items.map((a) => (
                    <li
                      key={a.id}
                      draggable
                      onDragStart={(e) => {
                        setDragId(a.id);
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", a.id);
                      }}
                      onDragEnd={() => {
                        setDragId(null);
                        setOverCol(null);
                      }}
                      className={cn(
                        "cursor-grab rounded-xl border border-line bg-white p-3 shadow-[0_1px_2px_rgb(23_21_18/0.05)] transition-[box-shadow,opacity] hover:shadow-soft active:cursor-grabbing",
                        dragId === a.id && "opacity-50",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold leading-tight">{a.company}</div>
                          <div className="mt-0.5 text-[13px] text-fg-2">{a.role}</div>
                        </div>
                        <button type="button" aria-label={`Delete ${a.company}`} onClick={() => remove(a)} className="rounded-md p-1 text-fg-3 hover:bg-paper-2 hover:text-[#b4233c]">
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                      {a.location && <div className="mt-1 text-xs text-text-muted">{a.location}</div>}
                      {a.notes && <p className="mt-2 line-clamp-3 text-xs text-text-secondary">{a.notes}</p>}
                      <div className="mt-3 flex items-center gap-2">
                        <select aria-label={`Move ${a.company}`} value={a.status} onChange={(e) => move(a, e.target.value as AppStatus)} className="h-7 min-w-0 flex-1 rounded-lg border border-line bg-paper px-2 text-xs text-fg-2">
                          {COLUMNS.map((c) => <option key={c.status} value={c.status}>{c.label}</option>)}
                        </select>
                        {a.job_url && (
                          <a href={a.job_url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${a.company} posting`} className="rounded-md p-1.5 text-fg-3 hover:bg-paper-2 hover:text-fg">
                            <ExternalLink className="size-4" />
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
