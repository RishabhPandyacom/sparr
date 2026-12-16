"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { Application } from "@/lib/api/types";
import { CURRENCIES, PRIORITIES, SOURCES, WORK_MODES } from "@/lib/jobs/model";
import { cn } from "@/lib/utils";
import { ghostInputCls, Panel } from "./kit";

export type Patch = (values: Partial<Application>) => Promise<boolean>;

/** Notion-style property list. Every field saves on blur, Enter, or change. */
export function DetailsCard({ app, onPatch }: { app: Application; onPatch: Patch }) {
  return (
    <Panel title="Details">
      <dl className="-mx-2 grid grid-cols-[104px_1fr] items-center gap-x-2 gap-y-0.5 text-sm">
        <Prop label="Company" htmlFor="f-company">
          <TextProp id="f-company" value={app.company} required onCommit={(v) => onPatch({ company: v! })} />
        </Prop>
        <Prop label="Role" htmlFor="f-role">
          <TextProp id="f-role" value={app.role} required onCommit={(v) => onPatch({ role: v! })} />
        </Prop>
        <Prop label="Location" htmlFor="f-location">
          <TextProp id="f-location" value={app.location} placeholder="Add a location" onCommit={(v) => onPatch({ location: v })} />
        </Prop>
        <Prop label="Work mode" htmlFor="f-mode">
          <SelectProp
            id="f-mode"
            value={app.work_mode ?? ""}
            options={[{ value: "", label: "Not set" }, ...WORK_MODES]}
            onCommit={(v) => onPatch({ work_mode: (v || null) as Application["work_mode"] })}
          />
        </Prop>
        <Prop label="Priority" htmlFor="f-priority">
          <SelectProp
            id="f-priority"
            value={String(app.priority ?? 0)}
            options={PRIORITIES.map((p) => ({ value: String(p.value), label: p.label }))}
            onCommit={(v) => onPatch({ priority: Number(v) })}
          />
        </Prop>
        <Prop label="Source" htmlFor="f-source">
          <TextProp id="f-source" value={app.source} placeholder="Where you found it" list="job-sources" onCommit={(v) => onPatch({ source: v })} />
          <datalist id="job-sources">
            {SOURCES.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Prop>
        <Prop label="Salary" htmlFor="f-salary-min">
          <SalaryProp app={app} onPatch={onPatch} />
        </Prop>
        <Prop label="Applied" htmlFor="f-applied">
          <DateProp id="f-applied" value={app.applied_on} onCommit={(v) => onPatch({ applied_on: v })} />
        </Prop>
        <Prop label="Closes" htmlFor="f-deadline">
          <DateProp id="f-deadline" value={app.deadline} onCommit={(v) => onPatch({ deadline: v })} />
        </Prop>
        <Prop label="Link" htmlFor="f-url">
          <TextProp
            id="f-url"
            type="url"
            value={app.job_url}
            placeholder="https://"
            validate={(v) => (v && !/^https?:\/\//.test(v) ? "Start the link with http:// or https://" : null)}
            onCommit={(v) => onPatch({ job_url: v })}
          />
        </Prop>
        <Prop label="Tags" htmlFor="f-tags" alignTop>
          <TagsProp id="f-tags" tags={app.tags ?? []} onCommit={(tags) => onPatch({ tags })} />
        </Prop>
      </dl>
    </Panel>
  );
}

function Prop({ label, htmlFor, alignTop, children }: { label: string; htmlFor: string; alignTop?: boolean; children: React.ReactNode }) {
  return (
    <>
      <dt className={cn("px-2 text-[13px] text-fg-3", alignTop && "self-start pt-1.5")}>
        <label htmlFor={htmlFor}>{label}</label>
      </dt>
      <dd className="min-w-0">{children}</dd>
    </>
  );
}

function TextProp({
  id,
  value,
  onCommit,
  placeholder,
  required,
  type = "text",
  list,
  validate,
}: {
  id: string;
  value: string | null;
  onCommit: (v: string | null) => Promise<boolean>;
  placeholder?: string;
  required?: boolean;
  type?: string;
  list?: string;
  validate?: (v: string) => string | null;
}) {
  const [draft, setDraft] = useState(value ?? "");
  const [error, setError] = useState<string | null>(null);
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    setSynced(value);
    setDraft(value ?? "");
  }

  async function commit() {
    const next = draft.trim();
    if (next === (value ?? "")) return setError(null);
    if (required && !next) {
      setDraft(value ?? "");
      return setError(null);
    }
    const problem = validate?.(next) ?? null;
    setError(problem);
    if (problem) return;
    if (!(await onCommit(next || null))) setDraft(value ?? "");
  }

  return (
    <>
      <input
        id={id}
        type={type}
        list={list}
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setDraft(value ?? "");
            setError(null);
          }
        }}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        className={cn(ghostInputCls, "truncate", error && "border-[#d92d4b]")}
      />
      {error && (
        <p id={`${id}-err`} role="alert" className="px-2 pt-0.5 text-xs text-[#b4233c]">
          {error}
        </p>
      )}
    </>
  );
}

function SelectProp({
  id,
  value,
  options,
  onCommit,
}: {
  id: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onCommit: (v: string) => Promise<boolean>;
}) {
  return (
    <select id={id} value={value} onChange={(e) => onCommit(e.target.value)} className={cn(ghostInputCls, "cursor-pointer")}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function DateProp({ id, value, onCommit }: { id: string; value: string | null; onCommit: (v: string | null) => Promise<boolean> }) {
  return (
    <input
      id={id}
      type="date"
      value={value ?? ""}
      onChange={(e) => onCommit(e.target.value || null)}
      className={cn(ghostInputCls, !value && "text-fg-3")}
    />
  );
}

function SalaryProp({ app, onPatch }: { app: Application; onPatch: Patch }) {
  const [lo, setLo] = useState(app.salary_min?.toString() ?? "");
  const [hi, setHi] = useState(app.salary_max?.toString() ?? "");
  const [error, setError] = useState<string | null>(null);
  const [synced, setSynced] = useState(`${app.salary_min}-${app.salary_max}`);
  const key = `${app.salary_min}-${app.salary_max}`;
  if (synced !== key) {
    setSynced(key);
    setLo(app.salary_min?.toString() ?? "");
    setHi(app.salary_max?.toString() ?? "");
  }
  const num = (s: string) => (s.trim() === "" ? null : Math.round(Number(s.replace(/[^\d.]/g, ""))));

  async function commit() {
    const a = num(lo);
    const b = num(hi);
    if (a === app.salary_min && b === app.salary_max) return;
    if (a != null && b != null && a > b) return setError("The minimum is higher than the maximum.");
    setError(null);
    await onPatch({ salary_min: a, salary_max: b, ...(a != null || b != null ? { currency: app.currency ?? "AUD" } : {}) });
  }

  return (
    <div>
      <div className="flex items-center gap-1">
        <input
          id="f-salary-min"
          inputMode="numeric"
          aria-label="Salary minimum"
          placeholder="Min"
          value={lo}
          onChange={(e) => setLo(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className={cn(ghostInputCls, "min-w-0 tabular-nums")}
        />
        <span className="text-fg-3" aria-hidden>
          –
        </span>
        <input
          inputMode="numeric"
          aria-label="Salary maximum"
          placeholder="Max"
          value={hi}
          onChange={(e) => setHi(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className={cn(ghostInputCls, "min-w-0 tabular-nums")}
        />
        <select
          aria-label="Currency"
          value={app.currency ?? "AUD"}
          onChange={(e) => onPatch({ currency: e.target.value })}
          className={cn(ghostInputCls, "w-[72px] shrink-0 cursor-pointer px-1")}
        >
          {CURRENCIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      {error && (
        <p role="alert" className="px-2 pt-0.5 text-xs text-[#b4233c]">
          {error}
        </p>
      )}
    </div>
  );
}

function TagsProp({ id, tags, onCommit }: { id: string; tags: string[]; onCommit: (t: string[]) => Promise<boolean> }) {
  const [draft, setDraft] = useState("");
  async function add() {
    const t = draft.trim().toLowerCase();
    if (!t || tags.includes(t)) return setDraft("");
    if (await onCommit([...tags, t])) setDraft("");
  }
  return (
    <div className="flex flex-wrap items-center gap-1 px-1 py-1">
      {tags.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded-full bg-paper-2 py-0.5 pr-1 pl-2 text-xs text-fg-2">
          {t}
          <button
            type="button"
            aria-label={`Remove tag ${t}`}
            onClick={() => onCommit(tags.filter((x) => x !== t))}
            className="rounded-full p-0.5 text-fg-3 hover:bg-line hover:text-fg"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        maxLength={30}
        placeholder={tags.length ? "Add" : "Add a tag"}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            void add();
          }
          if (e.key === "Backspace" && !draft && tags.length) void onCommit(tags.slice(0, -1));
        }}
        onBlur={() => draft && add()}
        className="h-6 min-w-16 flex-1 bg-transparent px-1 text-xs outline-none placeholder:text-fg-3"
      />
    </div>
  );
}
