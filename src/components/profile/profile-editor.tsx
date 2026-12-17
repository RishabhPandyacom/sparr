"use client";

import { useState } from "react";
import { Eye, Plus, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import type { ProfileLinkRow, PublicProfileRow } from "@/lib/api/types";
import { linkProblem, parseSkills, slugProblem } from "@/lib/profile/slug";
import { MiniButton, inputCls } from "@/components/jobs/kit";
import { ConfirmDialog } from "@/components/network/confirm";

export type ResumeOption = { id: string; title: string; shared: boolean };

type Draft = Omit<PublicProfileRow, "skills"> & { skills: string };

const area = `${inputCls} h-auto min-h-24 py-2 leading-relaxed`;

export function ProfileEditor({
  initial,
  exists,
  resumes,
  origin,
}: {
  initial: PublicProfileRow;
  exists: boolean;
  resumes: ResumeOption[];
  origin: string;
}) {
  const [d, setD] = useState<Draft>({ ...initial, skills: initial.skills.join(", ") });
  const [saved, setSaved] = useState(exists);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  const slugErr = slugProblem(d.slug);
  const linkErrs = d.links.map((l) => (l.url ? linkProblem(l.url) : null));
  const invalid = !!slugErr || !d.display_name.trim() || linkErrs.some(Boolean) || d.links.some((l) => !l.label.trim() || !l.url.trim());
  const chosen = resumes.find((r) => r.id === d.resume_id);

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      await api("/api/public-profile", {
        method: "PUT",
        json: {
          ...d,
          skills: parseSkills(d.skills),
          headline: d.headline || null,
          about: d.about || null,
          location: d.location || null,
          resume_id: d.resume_id || null,
        },
      });
      setSaved(true);
      setMessage({ tone: "ok", text: d.is_public ? "Saved. Your page is live." : "Saved. Your page is private until you publish it." });
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof ApiError ? e.message : "Could not save." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <form
        className="grid min-w-0 gap-5 rounded-2xl border border-line bg-white p-6 shadow-[0_1px_2px_rgb(23_21_18/0.04)]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!invalid) void save();
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-medium">
            Name
            <input className={inputCls} value={d.display_name} maxLength={80} onChange={(e) => set("display_name", e.target.value)} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Location
            <input className={inputCls} value={d.location ?? ""} maxLength={80} placeholder="Sydney, NSW" onChange={(e) => set("location", e.target.value)} />
          </label>
        </div>
        <label className="grid gap-1.5 text-sm font-medium">
          Headline
          <input className={inputCls} value={d.headline ?? ""} maxLength={120} placeholder="Analytics graduate looking for a first data role" onChange={(e) => set("headline", e.target.value)} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          About
          <textarea className={area} value={d.about ?? ""} maxLength={1200} onChange={(e) => set("about", e.target.value)} />
          <span className="text-xs font-normal text-fg-3">{(d.about ?? "").length}/1200. Write only what you are happy for a stranger to read.</span>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Skills
          <input className={inputCls} value={d.skills} onChange={(e) => set("skills", e.target.value)} placeholder="SQL, Python, Tableau" />
          <span className="text-xs font-normal text-fg-3">Separate with commas. Up to 20.</span>
        </label>

        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">Links</legend>
          {d.links.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[140px_1fr_auto]">
              <input
                aria-label={`Link ${i + 1} label`}
                className={inputCls}
                value={l.label}
                maxLength={40}
                placeholder="GitHub"
                onChange={(e) => set("links", d.links.map((x, j): ProfileLinkRow => (j === i ? { ...x, label: e.target.value } : x)))}
              />
              <input
                aria-label={`Link ${i + 1} address`}
                aria-invalid={!!linkErrs[i]}
                className={`${inputCls} col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto`}
                value={l.url}
                maxLength={300}
                placeholder="https://github.com/you"
                onChange={(e) => set("links", d.links.map((x, j): ProfileLinkRow => (j === i ? { ...x, url: e.target.value } : x)))}
              />
              <MiniButton aria-label={`Remove link ${i + 1}`} onClick={() => set("links", d.links.filter((_, j) => j !== i))}>
                <Trash2 />
              </MiniButton>
              {linkErrs[i] && <p className="col-span-full text-xs text-[#b4233c]">{linkErrs[i]}</p>}
            </div>
          ))}
          {d.links.length < 6 && (
            <div>
              <MiniButton tone="outline" onClick={() => set("links", [...d.links, { label: "", url: "" }])}>
                <Plus /> Add a link
              </MiniButton>
            </div>
          )}
        </fieldset>

        <label className="grid gap-1.5 text-sm font-medium">
          Résumé to link
          <select className={inputCls} value={d.resume_id ?? ""} onChange={(e) => set("resume_id", e.target.value || null)}>
            <option value="">None</option>
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
          <span className="text-xs font-normal text-fg-3">
            {chosen && !chosen.shared
              ? "This résumé is not shared yet, so no link will show. Turn on sharing for it in the studio."
              : "Only shown when that résumé is shared."}
          </span>
        </label>

        <label className="grid gap-1.5 text-sm font-medium">
          Page address
          <div className="flex items-center gap-1 rounded-lg border border-line-2 bg-white pl-3 shadow-[0_1px_2px_rgb(23_21_18/0.04)] focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15">
            <span className="shrink-0 text-[13px] text-fg-3">{origin.replace(/^https?:\/\//, "")}/p/</span>
            <input
              className="h-9 min-w-0 flex-1 bg-transparent pr-3 text-sm outline-none"
              value={d.slug}
              aria-invalid={!!slugErr}
              aria-describedby="slug-help"
              onChange={(e) => set("slug", e.target.value.toLowerCase())}
            />
          </div>
          <span id="slug-help" className={`text-xs font-normal ${slugErr ? "text-[#b4233c]" : "text-fg-3"}`}>
            {slugErr ?? "Looks good."}
          </span>
        </label>

        <div className="grid gap-3 rounded-xl bg-paper p-4">
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={d.is_public} onChange={(e) => set("is_public", e.target.checked)} className="mt-0.5 size-4 accent-[#5b3df5]" />
            <span>
              <span className="font-medium">Publish this page</span>
              <span className="block text-[13px] text-fg-3">Anyone with the link can read it. Switch off to hide it again immediately.</span>
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={d.indexable} disabled={!d.is_public} onChange={(e) => set("indexable", e.target.checked)} className="mt-0.5 size-4 accent-[#5b3df5] disabled:opacity-50" />
            <span>
              <span className="font-medium">Let search engines list it</span>
              <span className="block text-[13px] text-fg-3">Off by default. Only people with the link find you.</span>
            </span>
          </label>
        </div>

        {message && (
          <p role={message.tone === "error" ? "alert" : "status"} className={`text-sm ${message.tone === "error" ? "text-[#b4233c]" : "text-[#1f7a4d]"}`}>
            {message.text}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={busy || invalid}
            className="inline-flex h-9 items-center rounded-full bg-fg px-5 text-sm font-medium text-white outline-none hover:bg-black focus-visible:ring-4 focus-visible:ring-brand/25 disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save"}
          </button>
          {saved && d.is_public && (
            <a
              href={`/p/${d.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-2 bg-white px-4 text-sm font-medium hover:bg-paper"
            >
              <Eye className="size-4" aria-hidden /> View page
            </a>
          )}
          {saved && (
            <MiniButton className="ml-auto text-[#b4233c]" onClick={() => setConfirmDelete(true)}>
              Delete page
            </MiniButton>
          )}
        </div>
      </form>

      <aside aria-label="Preview" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        <p className="mb-2 text-[13px] font-medium text-fg-3">Preview</p>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgb(23_21_18/0.04)]">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[15px] font-semibold text-brand">
              {(d.display_name.trim()[0] ?? "?").toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">{d.display_name || "Your name"}</p>
              <p className="truncate text-[13px] text-fg-3">{[d.headline, d.location].filter(Boolean).join(" · ") || "Headline and location"}</p>
            </div>
          </div>
          {d.about && <p className="mt-3 line-clamp-4 text-sm text-fg-2">{d.about}</p>}
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {parseSkills(d.skills).slice(0, 8).map((s) => (
              <li key={s} className="rounded-full bg-paper-2 px-2.5 py-0.5 text-xs text-fg-2">
                {s}
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-3 text-[13px] text-fg-3">
          {d.is_public ? "Published: anyone with the link can see this." : "Private: only you can see this."} Your email, applications and
          notes are never part of the page.
        </p>
      </aside>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete your public page?"
        description="The page and its address are removed. Nothing else in your account changes."
        confirmLabel="Delete page"
        onConfirm={async () => {
          await api("/api/public-profile", { method: "DELETE" });
          setSaved(false);
          setD((p) => ({ ...p, is_public: false, indexable: false }));
          setMessage({ tone: "ok", text: "Page deleted." });
        }}
      />
    </div>
  );
}
