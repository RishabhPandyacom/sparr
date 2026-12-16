/**
 * Product UI compositions used as marketing imagery. They are built in code so
 * they stay crisp at every size and match the brand exactly. All names and
 * figures are fictional sample data. Swap for real screenshots once the app
 * has seeded demo data.
 */
import {
  Check,
  CircleDot,
  FileText,
  Kanban,
  LayoutGrid,
  MessageSquare,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const SCREEN_W = 1120;
export const SCREEN_H = 700;

type NavKey = "plan" | "resume" | "interviews" | "tracker" | "salary";

const NAV: { key: NavKey; label: string; Icon: typeof FileText }[] = [
  { key: "plan", label: "Career plan", Icon: LayoutGrid },
  { key: "resume", label: "Résumés", Icon: FileText },
  { key: "interviews", label: "Interviews", Icon: MessageSquare },
  { key: "tracker", label: "Applications", Icon: Kanban },
  { key: "salary", label: "Salary", Icon: Wallet },
];

function Frame({ active, title, children }: { active: NavKey; title: string; children: React.ReactNode }) {
  return (
    <div
      className="flex overflow-hidden rounded-[14px] bg-white text-[13px] text-fg"
      style={{ width: SCREEN_W, height: SCREEN_H, boxShadow: "var(--shadow-window)" }}
    >
      <aside className="flex w-[208px] shrink-0 flex-col border-r border-line bg-paper px-3 py-4">
        <div className="mb-5 flex items-center gap-2 px-2">
          <svg viewBox="0 0 32 32" className="size-6">
            <rect width="32" height="32" rx="9" fill="#171512" />
            <rect x="7" y="17" width="4.5" height="8" rx="1.6" fill="#fff" opacity=".55" />
            <rect x="13.75" y="12" width="4.5" height="13" rx="1.6" fill="#fff" opacity=".8" />
            <rect x="20.5" y="7" width="4.5" height="18" rx="1.6" fill="#fff" />
          </svg>
          <span className="text-[15px] font-semibold tracking-[-0.03em]">Sparr</span>
        </div>
        <nav className="flex flex-col gap-0.5">
          {NAV.map(({ key, label, Icon }) => (
            <div
              key={key}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium",
                key === active ? "bg-white text-fg shadow-[0_0_0_1px_var(--color-line)]" : "text-fg-3",
              )}
            >
              <Icon className="size-[15px]" strokeWidth={1.8} />
              {label}
            </div>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-2.5 rounded-lg px-2 py-2">
          <span className="flex size-7 items-center justify-center rounded-full bg-lilac text-[11px] font-semibold text-brand">
            MO
          </span>
          <div className="leading-tight">
            <div className="text-[12px] font-medium">Maya Okafor</div>
            <div className="text-[11px] text-fg-3">Free plan</div>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <header className="flex h-12 items-center justify-between border-b border-line px-6">
          <span className="font-semibold tracking-[-0.01em]">{title}</span>
          <span className="rounded-full bg-paper-2 px-2.5 py-1 text-[11px] font-medium text-fg-2">Sample data</span>
        </header>
        <div className="min-h-0 flex-1">{children}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ tracker */
const COLS: { name: string; dot: string; cards: { co: string; role: string; where: string; tint: string; hot?: boolean }[] }[] = [
  {
    name: "Wishlist",
    dot: "bg-fg-3",
    cards: [
      { co: "Northwind Labs", role: "Data Analyst", where: "Remote · Sydney", tint: "bg-sky" },
      { co: "Alder & Finch", role: "Junior Product Designer", where: "Melbourne", tint: "bg-rose" },
      { co: "Orbital Foods", role: "Operations Analyst", where: "Brisbane", tint: "bg-butter" },
    ],
  },
  {
    name: "Applied",
    dot: "bg-[#e0a100]",
    cards: [
      { co: "Brightside Health", role: "Business Analyst", where: "Sydney", tint: "bg-mint" },
      { co: "Kite Analytics", role: "Graduate Data Analyst", where: "Hybrid · Perth", tint: "bg-peach" },
    ],
  },
  {
    name: "Interviewing",
    dot: "bg-brand",
    cards: [
      { co: "Meridian Bank", role: "Risk Analyst", where: "Sydney", tint: "bg-lilac", hot: true },
      { co: "Fernhill Energy", role: "Analyst, Pricing", where: "Adelaide", tint: "bg-sky" },
    ],
  },
  {
    name: "Offer",
    dot: "bg-[#1f9d55]",
    cards: [{ co: "Tidewater Co.", role: "Data Analyst", where: "Remote", tint: "bg-mint" }],
  },
];

export function TrackerScreen() {
  return (
    <Frame active="tracker" title="Applications">
      <div className="flex h-full flex-col px-6 py-5">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <div className="text-[20px] font-semibold tracking-[-0.03em]">Your pipeline</div>
            <div className="mt-0.5 text-fg-3">8 active · 2 interviews this week</div>
          </div>
          <div className="flex gap-2">
            <span className="rounded-full bg-paper-2 px-3 py-1.5 text-[12px] font-medium text-fg-2">Board</span>
            <span className="rounded-full bg-fg px-3.5 py-1.5 text-[12px] font-medium text-white">+ Add job</span>
          </div>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-4 gap-3">
          {COLS.map((c) => (
            <div key={c.name} className="flex min-h-0 flex-col rounded-xl bg-paper p-2">
              <div className="mb-2 flex items-center gap-2 px-1.5 pt-1 text-[12px] font-semibold text-fg-2">
                <span className={cn("size-2 rounded-full", c.dot)} />
                {c.name}
                <span className="font-medium text-fg-3">{c.cards.length}</span>
              </div>
              <div className="flex flex-col gap-2">
                {c.cards.map((k) => (
                  <div
                    key={k.co}
                    className={cn(
                      "rounded-lg bg-white p-3 shadow-[0_0_0_1px_var(--color-line),0_1px_2px_rgb(23_21_18/0.04)]",
                      k.hot && "shadow-[0_0_0_1.5px_var(--color-brand),0_8px_20px_-8px_rgb(91_61_245/0.4)]",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className={cn("flex size-6 items-center justify-center rounded-md text-[11px] font-semibold", k.tint)}>
                        {k.co[0]}
                      </span>
                      <span className="truncate font-medium">{k.co}</span>
                    </div>
                    <div className="mt-2 text-[12.5px] text-fg-2">{k.role}</div>
                    <div className="mt-0.5 text-[11.5px] text-fg-3">{k.where}</div>
                    {k.hot && (
                      <div className="mt-2.5 flex items-center gap-1.5 rounded-md bg-brand-soft px-2 py-1 text-[11px] font-medium text-brand">
                        <CircleDot className="size-3" /> Round 2 · Thursday
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------- resume */
const SCORE: [string, number, number][] = [
  ["Contact & header", 11, 12],
  ["Impact & evidence", 20, 26],
  ["Completeness", 19, 22],
  ["Language quality", 14, 16],
  ["Format & length", 11, 12],
  ["Job match", 7, 12],
];

export function Ring({ value, size = 96, stroke = 9, label }: { value: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-paper-2)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-brand)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(c * value) / 100} ${c}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-[26px] font-semibold tracking-[-0.04em]">{value}</span>
        {label && <span className="mt-1 text-[10.5px] font-medium text-fg-3">{label}</span>}
      </div>
    </div>
  );
}

export function ResumeScreen() {
  return (
    <Frame active="resume" title="Résumé studio">
      <div className="grid h-full grid-cols-[1fr_300px]">
        <div className="flex items-start justify-center overflow-hidden bg-paper-2 p-6">
          <div className="w-[430px] bg-white px-8 py-8 shadow-[0_1px_2px_rgb(23_21_18/0.06),0_12px_30px_-12px_rgb(23_21_18/0.25)]" style={{ minHeight: 560 }}>
            <div className="text-[22px] font-semibold tracking-[-0.03em]">Maya Okafor</div>
            <div className="mt-0.5 text-[11px] text-fg-3">Data Analyst · Sydney · maya@example.com</div>
            <div className="mt-4 border-b border-fg/80 pb-0.5 text-[9.5px] font-semibold uppercase tracking-[0.12em]">Summary</div>
            <p className="mt-1.5 text-[10.5px] leading-[1.55] text-fg-2">
              Analytics graduate who turns messy operational data into decisions. Built dashboards used weekly by a team of 14.
            </p>
            <div className="mt-4 border-b border-fg/80 pb-0.5 text-[9.5px] font-semibold uppercase tracking-[0.12em]">Experience</div>
            <div className="mt-2 flex justify-between text-[11px] font-semibold">
              <span>Analyst Intern — Kite Analytics</span>
              <span className="font-normal text-fg-3">2025</span>
            </div>
            <ul className="mt-1.5 space-y-1 text-[10.5px] leading-[1.5] text-fg-2">
              <li className="flex gap-2"><span>•</span>Automated a weekly reporting pipeline in SQL and Python, cutting prep time from 6 hours to 40 minutes.</li>
              <li className="flex gap-2"><span>•</span>Analysed 120k customer records to find the churn drivers behind a 9% quarterly drop.</li>
              <li className="flex gap-2 rounded bg-butter/70 px-1 py-0.5"><span>•</span>Helped the team with various reporting tasks [add the result].</li>
            </ul>
            <div className="mt-4 border-b border-fg/80 pb-0.5 text-[9.5px] font-semibold uppercase tracking-[0.12em]">Skills</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {["SQL", "Python", "Tableau", "Excel", "A/B testing", "Statistics"].map((s) => (
                <span key={s} className="rounded bg-paper-2 px-1.5 py-0.5 text-[10px] font-medium text-fg-2">{s}</span>
              ))}
            </div>
          </div>
        </div>
        <div className="border-l border-line px-5 py-5">
          <div className="flex items-center gap-4">
            <Ring value={82} label="/ 100" />
            <div>
              <div className="font-semibold">Strong</div>
              <div className="mt-0.5 text-[12px] leading-snug text-fg-3">Every point traces to a check you can read.</div>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            {SCORE.map(([name, got, max]) => (
              <div key={name}>
                <div className="mb-1 flex justify-between text-[12px]">
                  <span className="font-medium text-fg-2">{name}</span>
                  <span className="tabular-nums text-fg-3">{got}/{max}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-paper-2">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${(got / max) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-lg bg-butter/60 p-3 text-[12px] leading-snug text-fg-2">
            <span className="font-semibold text-fg">Fix next:</span> one bullet has no result. Add a number you can stand behind.
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ---------------------------------------------------------------- interview */
const RUBRIC: [string, number][] = [
  ["Structure", 4],
  ["Evidence", 3],
  ["Clarity", 4],
  ["Impact", 2],
];

export function InterviewScreen() {
  return (
    <Frame active="interviews" title="Mock interview · Data Analyst">
      <div className="grid h-full grid-cols-[1fr_290px]">
        <div className="flex flex-col gap-3.5 px-7 py-6">
          <div className="flex items-center justify-between text-[12px] text-fg-3">
            <span className="flex items-center gap-1.5 font-medium text-fg-2">
              <span className="size-1.5 rounded-full bg-[#e5484d]" /> Question 3 of 6
            </span>
            <span className="font-mono tabular-nums">08:42</span>
          </div>
          <div className="max-w-[86%] rounded-2xl rounded-tl-md bg-paper px-4 py-3 leading-relaxed">
            Tell me about a time your analysis changed a decision.
          </div>
          <div className="max-w-[86%] self-end rounded-2xl rounded-tr-md bg-fg px-4 py-3 leading-relaxed text-white">
            At Kite I noticed a churn spike in one segment. I pulled 120k records, isolated the pricing change as the driver, and the team rolled it back within a week.
          </div>
          <div className="max-w-[92%] rounded-2xl border border-brand/20 bg-brand-soft/60 px-4 py-3 leading-relaxed">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-brand">Feedback</div>
            Clear situation and action. <span className="font-medium">Quantify the outcome</span>: what did the rollback recover?
          </div>
          <div className="mt-auto flex items-center gap-2 rounded-xl bg-white px-4 py-3 shadow-[0_0_0_1px_var(--color-line-2)]">
            <span className="text-fg-3">Type your answer…</span>
            <span className="ml-auto rounded-full bg-fg px-3 py-1 text-[12px] font-medium text-white">Send</span>
          </div>
        </div>
        <div className="border-l border-line bg-paper px-5 py-6">
          <div className="text-[12px] font-semibold uppercase tracking-[0.1em] text-fg-3">Rubric · this answer</div>
          <div className="mt-4 space-y-4">
            {RUBRIC.map(([k, v]) => (
              <div key={k}>
                <div className="mb-1.5 flex justify-between text-[12.5px]">
                  <span className="font-medium">{k}</span>
                  <span className="tabular-nums text-fg-3">{v}/5</span>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <span key={i} className={cn("h-1.5 flex-1 rounded-full", i <= v ? "bg-brand" : "bg-line")} />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 text-[12px] font-semibold uppercase tracking-[0.1em] text-fg-3">Rounds</div>
          <div className="mt-3 space-y-2">
            {["Chat", "Multiple choice", "Live coding"].map((r, i) => (
              <div key={r} className={cn("flex items-center justify-between rounded-lg bg-white px-3 py-2 shadow-[0_0_0_1px_var(--color-line)]", i === 0 && "shadow-[0_0_0_1.5px_var(--color-brand)]")}>
                <span className="font-medium">{r}</span>
                {i === 0 ? <span className="text-[11px] font-medium text-brand">In progress</span> : <span className="text-[11px] text-fg-3">Up next</span>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------- salary */
const MULTS: [string, string, string][] = [
  ["Base for Data Analyst", "$78,000", "role family median"],
  ["City: Sydney", "× 1.08", "cost-of-labour index"],
  ["Industry: Finance", "× 1.05", "sector premium"],
  ["Experience: Graduate", "× 0.96", "0–1 years"],
];

export function SalaryScreen() {
  return (
    <Frame active="salary" title="Salary negotiator">
      <div className="grid h-full grid-cols-[1fr_330px] gap-0">
        <div className="px-8 py-7">
          <div className="text-[12px] font-semibold uppercase tracking-[0.1em] text-fg-3">Suggested range</div>
          <div className="mt-2 text-[40px] font-semibold leading-none tracking-[-0.045em]">
            $81k <span className="text-fg-3">–</span> $97k
          </div>
          <div className="mt-1 text-fg-3">Aim for $89k · walk-away floor $81k</div>
          <div className="relative mt-7 h-2.5 rounded-full bg-paper-2">
            <div className="absolute inset-y-0 left-[18%] right-[14%] rounded-full bg-brand/25" />
            <div className="absolute inset-y-0 left-[18%] w-[34%] rounded-full bg-brand" />
            <span className="absolute left-[52%] top-1/2 size-4 -translate-y-1/2 rounded-full border-[3px] border-white bg-brand shadow" />
          </div>
          <div className="mt-2 flex justify-between text-[11.5px] text-fg-3">
            <span>$70k</span><span>$85k</span><span>$100k</span>
          </div>
          <div className="mt-7 divide-y divide-line rounded-xl bg-white shadow-[0_0_0_1px_var(--color-line)]">
            {MULTS.map(([a, b, c]) => (
              <div key={a} className="flex items-center justify-between px-4 py-3">
                <div>
                  <div className="font-medium">{a}</div>
                  <div className="text-[11.5px] text-fg-3">{c}</div>
                </div>
                <span className="font-mono text-[13px] tabular-nums">{b}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="border-l border-line bg-paper px-6 py-7">
          <div className="text-[12px] font-semibold uppercase tracking-[0.1em] text-fg-3">Your six-line script</div>
          <ol className="mt-4 space-y-3 text-[12.5px] leading-snug text-fg-2">
            {[
              "Thank them and restate your excitement for the role.",
              "Anchor: “Based on the scope, I was targeting $89k.”",
              "Give one reason tied to the work you will own.",
              "Pause. Let them respond first.",
              "Ask about bonus and review timing if base is fixed.",
              "Agree next steps and a date.",
            ].map((t, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white text-[10.5px] font-semibold shadow-[0_0_0_1px_var(--color-line-2)]">{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Frame>
  );
}

/* --------------------------------------------------------------------- plan */
export function PlanScreen() {
  const steps: [string, string, boolean][] = [
    ["Name your target role", "Data Analyst · Sydney", true],
    ["List your core skills", "6 of 7 typically asked for", true],
    ["Quantify three more bullets", "Biggest lift to your score", false],
    ["Tailor to a job description", "Paste one to see keyword gaps", false],
    ["Apply to five roles this week", "Add them to your pipeline", false],
  ];
  return (
    <Frame active="plan" title="Career plan">
      <div className="grid h-full grid-cols-[320px_1fr]">
        <div className="border-r border-line bg-paper px-7 py-7">
          <div className="text-[12px] font-semibold uppercase tracking-[0.1em] text-fg-3">Readiness</div>
          <div className="mt-4"><Ring value={64} size={150} stroke={12} label="Getting there" /></div>
          <div className="mt-6 space-y-2.5 text-[12.5px]">
            {[["Role clarity", "10/10"], ["Core skills", "26/30"], ["Evidence", "9/20"], ["Job match", "Add a JD"]].map(([k, v]) => (
              <div key={k} className="flex justify-between">
                <span className="text-fg-2">{k}</span>
                <span className="tabular-nums text-fg-3">{v}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="px-8 py-7">
          <div className="text-[20px] font-semibold tracking-[-0.03em]">Your next five moves</div>
          <div className="mt-0.5 text-fg-3">Ordered by how much each one lifts your score.</div>
          <div className="mt-5 space-y-2.5">
            {steps.map(([t, s, done]) => (
              <div key={t} className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-[0_0_0_1px_var(--color-line)]">
                <span className={cn("flex size-5 items-center justify-center rounded-full", done ? "bg-brand text-white" : "shadow-[inset_0_0_0_1.5px_var(--color-line-2)]")}>
                  {done && <Check className="size-3" strokeWidth={3} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className={cn("font-medium", done && "text-fg-3 line-through decoration-fg-3/40")}>{t}</div>
                  <div className="text-[11.5px] text-fg-3">{s}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Frame>
  );
}


