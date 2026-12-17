"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { publicSalaryEstimate, type EstimateRequest, type EstimateResponse } from "@/lib/api/public";
import type { Currency, Strategy } from "@/lib/api/types";
import { ROLE_SUGGESTIONS } from "@/lib/resume/roleLibrary";
import { SalaryRange } from "@/components/plan/salary-range";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const CURRENCIES: Currency[] = ["AUD", "USD", "GBP"];
const STYLES: { value: Strategy; label: string }[] = [
  { value: "collaborative", label: "Collaborative" },
  { value: "data_driven", label: "Data-driven" },
  { value: "assertive", label: "Assertive" },
  { value: "flexible", label: "Flexible" },
];

/**
 * Salary estimate + negotiation script, live as you type. One component for
 * the signed-in Salary Negotiator ("app") and the free public calculator
 * ("public"); both call the same Python engine.
 */
export function SalaryTool({ mode, initialRole = "" }: { mode: "app" | "public"; initialRole?: string }) {
  const [role, setRole] = useState(initialRole);
  const [location, setLocation] = useState("");
  const [years, setYears] = useState("1");
  const [currency, setCurrency] = useState<Currency>("AUD");
  const [offer, setOffer] = useState("");
  const [target, setTarget] = useState("");
  const [strategy, setStrategy] = useState<Strategy>("collaborative");
  const [result, setResult] = useState<EstimateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const seq = useRef(0);

  const ready = role.trim().length >= 2 && location.trim().length >= 2;

  useEffect(() => {
    if (!ready) return;
    const body: EstimateRequest = {
      role: role.trim(),
      location: location.trim(),
      experience_years: Math.max(0, Math.min(40, Math.round(Number(years) || 0))),
      currency,
      current_offer: Number(offer) > 0 ? Number(offer) : null,
      target_salary: Number(target) > 0 ? Number(target) : null,
      strategy,
    };
    const mine = ++seq.current;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const r =
          mode === "app"
            ? await api<EstimateResponse>("/api/salary/estimate", { method: "POST", json: body })
            : await publicSalaryEstimate(body);
        if (mine === seq.current) {
          setResult(r);
          setError(null);
        }
      } catch (e) {
        if (mine === seq.current) setError(e instanceof Error ? e.message : "Something went wrong.");
      } finally {
        if (mine === seq.current) setLoading(false);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [ready, role, location, years, currency, offer, target, strategy, mode]);

  async function copyScript() {
    if (!result) return;
    await navigator.clipboard.writeText(result.script.lines.join("\n\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    toast.success("Script copied");
  }

  const field = "grid gap-1.5";
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <section aria-labelledby="salary-inputs" className="h-fit rounded-xl border border-line bg-white p-5">
        <h2 id="salary-inputs" className="text-sm font-semibold text-fg">Your details</h2>
        <div className="mt-4 grid gap-4">
          <div className={field}>
            <Label htmlFor="st-role">Role</Label>
            <Input id="st-role" list="st-roles" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Data Analyst" autoComplete="off" />
            <datalist id="st-roles">
              {ROLE_SUGGESTIONS.map((r) => <option key={r} value={r} />)}
            </datalist>
          </div>
          <div className={field}>
            <Label htmlFor="st-location">City or country</Label>
            <Input id="st-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Melbourne" />
          </div>
          <div className={field}>
            <Label htmlFor="st-years">Years of relevant experience</Label>
            <Input id="st-years" type="number" inputMode="numeric" min={0} max={40} value={years} onChange={(e) => setYears(e.target.value)} />
          </div>
          <fieldset className={field}>
            <legend className="mb-1.5 text-sm font-medium text-fg">Currency</legend>
            <div className="inline-flex w-fit rounded-lg border border-line bg-paper-2 p-0.5">
              {CURRENCIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={currency === c}
                  onClick={() => setCurrency(c)}
                  className={cn(
                    "rounded-md px-3 py-1 text-sm transition-colors",
                    currency === c ? "bg-white font-medium text-fg shadow-sm" : "text-fg-2 hover:text-fg",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className={field}>
              <Label htmlFor="st-offer">Offer you have (optional)</Label>
              <Input id="st-offer" type="number" inputMode="numeric" min={0} value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="85000" />
            </div>
            <div className={field}>
              <Label htmlFor="st-target">Number you want (optional)</Label>
              <Input id="st-target" type="number" inputMode="numeric" min={0} value={target} onChange={(e) => setTarget(e.target.value)} placeholder="95000" />
            </div>
          </div>
        </div>
      </section>

      <div className="grid min-w-0 gap-5">
        <section aria-labelledby="salary-range" aria-busy={loading} className="rounded-xl border border-line bg-white p-5">
          <div className="flex items-center gap-2">
            <h2 id="salary-range" className="text-sm font-semibold text-fg">Market range</h2>
            {loading && <Loader2 className="size-3.5 animate-spin text-fg-3" aria-label="Updating" />}
            {result && <span className="ml-auto text-xs text-fg-3">{result.estimate.market}</span>}
          </div>
          {!ready && !result && (
            <p className="mt-3 text-sm text-fg-2">Enter a role and a location to see a range. It updates as you type.</p>
          )}
          {error && <p role="alert" className="mt-3 text-sm text-[#b4233c]">{error}</p>}
          {result && <SalaryRange estimate={result.estimate} />}
        </section>

        {result && (
          <section aria-labelledby="salary-script" className="rounded-xl border border-line bg-white p-5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="salary-script" className="text-sm font-semibold text-fg">What to say</h2>
              <Button variant="outline" size="sm" className="ml-auto" onClick={copyScript}>
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                Copy
              </Button>
            </div>
            <div role="radiogroup" aria-label="Tone" className="mt-3 flex flex-wrap gap-1.5">
              {STYLES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  role="radio"
                  aria-checked={strategy === s.value}
                  onClick={() => setStrategy(s.value)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition-colors",
                    strategy === s.value ? "border-fg bg-fg text-white" : "border-line text-fg-2 hover:border-line-2 hover:text-fg",
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-fg-3">{result.script.style_label}</p>
            <ol className="mt-4 grid gap-2.5">
              {result.script.lines.map((l, i) => (
                <li key={i} className="flex gap-3 text-sm leading-relaxed text-fg">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-paper-2 text-[11px] font-medium text-fg-2">{i + 1}</span>
                  <span>{l}</span>
                </li>
              ))}
            </ol>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-fg-3">Tips</h3>
                <ul className="mt-2 grid gap-1.5 text-sm text-fg-2">
                  {result.script.tips.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-fg-3">If they say no</h3>
                <ul className="mt-2 grid gap-1.5 text-sm text-fg-2">
                  {result.script.if_they_say_no.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
