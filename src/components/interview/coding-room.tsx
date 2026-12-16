"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Editor, { loader } from "@monaco-editor/react";
import { Check, ChevronDown, Loader2, Play, RotateCcw, Send, X } from "lucide-react";
import { submitCode } from "@/lib/interview/actions";
import { canonical, describe } from "@/lib/coding/grade";
import { LANGUAGES, fnName, starterFor, type Language, type Problem } from "@/lib/coding/problems";
import { runTests, warmPython, type RunResult } from "@/lib/coding/runner";
import { cn } from "@/lib/utils";

// Self-hosted (copied to public/ by scripts/copy-monaco.mjs) rather than the
// library's default CDN, so the coding round has no third-party runtime dependency.
loader.config({ paths: { vs: "/monaco/vs" } });

const EXAMPLES = 2;
const LEVEL = { easy: "Easy", medium: "Medium", hard: "Hard" } as const;

/**
 * The coding round. Tests run in this browser (see src/lib/coding/runner.ts);
 * the hidden tests ship with the page because the browser has to run them,
 * which is fine for practice.
 */
export function CodingRoom({
  sessionId,
  questionId,
  problem,
  initialLanguage,
}: {
  sessionId: string;
  questionId: string;
  problem: Problem;
  initialLanguage: Language;
}) {
  const [lang, setLang] = useState<Language>(initialLanguage);
  const [code, setCode] = useState<Record<Language, string>>({
    javascript: starterFor(problem, "javascript"),
    python: starterFor(problem, "python"),
  });
  const [run, setRun] = useState<(RunResult & { scope: "examples" | "all" }) | null>(null);
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState<"tests" | "console">("tests");
  const [py, setPy] = useState<"idle" | "loading" | "ready" | "failed">("idle");
  const [submitting, startSubmit] = useTransition();
  const outRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (lang !== "python" || py !== "idle") return;
    // Starting Pyodide is an external side effect; its status is mirrored into state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPy("loading");
    warmPython().then(
      () => setPy("ready"),
      () => setPy("failed"),
    );
  }, [lang, py]);

  async function execute(scope: "examples" | "all") {
    setRunning(true);
    setTab("tests");
    const which = scope === "examples" ? problem.tests.slice(0, EXAMPLES).map((_, i) => i) : problem.tests.map((_, i) => i);
    const res = await runTests(problem, lang, code[lang], which, lang === "python" && py !== "ready" ? 60000 : 4000);
    if (lang === "python" && !res.error) setPy("ready");
    setRun({ ...res, scope });
    setRunning(false);
    requestAnimationFrame(() => outRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
    return res;
  }

  function submit() {
    startSubmit(async () => {
      const res = await execute("all");
      if (res.error && !res.outcomes.length) return; // Show the error; nothing to grade yet.
      await submitCode(sessionId, questionId, code[lang], lang, res.outcomes);
    });
  }

  const busy = running || submitting;
  const examples = problem.tests.slice(0, EXAMPLES);
  const passed = run?.outcomes.filter((o) => o.passed).length ?? 0;
  const file = LANGUAGES.find((l) => l.id === lang)!.file;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
      <section aria-labelledby="problem-h" className="min-w-0 rounded-2xl border border-line bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
          <span className={cn("rounded-full px-2 py-0.5 font-medium", problem.level === "easy" ? "bg-mint" : problem.level === "medium" ? "bg-butter" : "bg-peach")}>
            {LEVEL[problem.level]}
          </span>
          {problem.topics.map((t) => (
            <span key={t} className="rounded-full bg-paper-2 px-2 py-0.5 text-fg-2">{t}</span>
          ))}
        </div>
        <h2 id="problem-h" className="mt-3 text-[20px] font-semibold tracking-[-0.02em]">{problem.title}</h2>
        <p className="mt-2 text-[14.5px] leading-relaxed text-fg-2">{problem.prompt}</p>

        <h3 className="mt-5 text-[13px] font-semibold">Examples</h3>
        <ul className="mt-2 grid gap-2">
          {examples.map((tc, i) => (
            <li key={i} className="overflow-x-auto rounded-xl bg-paper px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed">
              <div className="whitespace-nowrap text-fg">
                {fnName(problem, lang)}({tc.args.map((a) => canonical(a)).join(", ")})
              </div>
              <div className="whitespace-nowrap text-fg-3">→ {canonical(tc.expected)}</div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] text-fg-2">
          {problem.tests.length - EXAMPLES} more tests are hidden until you submit. Aim for <span className="font-medium text-fg">{problem.target}</span> time.
        </p>
        <details className="group mt-4">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-[13px] text-fg-2 hover:text-fg [&::-webkit-details-marker]:hidden">
            Need a nudge? <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <p className="mt-2 rounded-xl bg-sky/70 px-3.5 py-2.5 text-[13.5px] text-fg">{problem.hint}</p>
        </details>
      </section>

      <div className="grid min-w-0 grid-cols-1 content-start gap-4">
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
            <div role="radiogroup" aria-label="Language" className="inline-flex rounded-full bg-paper-2 p-0.5">
              {LANGUAGES.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  role="radio"
                  aria-checked={lang === l.id}
                  disabled={busy}
                  onClick={() => {
                    setLang(l.id);
                    setRun(null);
                  }}
                  className={cn(
                    "h-7 rounded-full px-3 text-[12.5px] font-medium outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20",
                    lang === l.id ? "bg-white text-fg shadow-[0_1px_2px_rgb(23_21_18/0.08)]" : "text-fg-2 hover:text-fg",
                  )}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <span className="font-mono text-[12px] text-fg-3">{file}</span>
            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCode((c) => ({ ...c, [lang]: starterFor(problem, lang) }))}
                disabled={busy}
                className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] text-fg-2 outline-none hover:bg-paper hover:text-fg focus-visible:ring-4 focus-visible:ring-brand/20 disabled:opacity-50 [&_svg]:size-3.5"
              >
                <RotateCcw aria-hidden /> Reset
              </button>
              <button
                type="button"
                onClick={() => void execute("examples")}
                disabled={busy || (lang === "python" && py === "loading")}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line-2 bg-white px-3 text-[12.5px] font-medium outline-none hover:bg-paper focus-visible:ring-4 focus-visible:ring-brand/20 disabled:opacity-50 [&_svg]:size-3.5"
              >
                {running && !submitting ? <Loader2 className="animate-spin" aria-hidden /> : <Play aria-hidden />} Run examples
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={busy || (lang === "python" && py === "loading")}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-fg px-3.5 text-[12.5px] font-medium text-white outline-none hover:bg-black focus-visible:ring-4 focus-visible:ring-brand/25 disabled:opacity-50 [&_svg]:size-3.5"
              >
                {submitting ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />} Submit
              </button>
            </div>
          </div>
          {lang === "python" && py !== "ready" && (
            <p className="border-b border-line bg-paper px-4 py-2 text-[12.5px] text-fg-2" aria-live="polite">
              {py === "failed"
                ? "Python couldn't load in this browser. Try JavaScript, or reload the page."
                : "Loading Python in your browser (about 12 MB, once). Your code runs here, not on a server."}
            </p>
          )}
          <div className="h-[46vh] min-h-[320px]">
            <Editor
              height="100%"
              language={lang}
              path={file}
              value={code[lang]}
              onChange={(v) => setCode((c) => ({ ...c, [lang]: v ?? "" }))}
              theme="vs-dark"
              options={{
                // Anti-cheat: Monaco renders its own right-click menu, so disable it here.
                contextmenu: false,
                minimap: { enabled: false },
                fontSize: 13,
                scrollBeyondLastLine: false,
                tabSize: lang === "python" ? 4 : 2,
                automaticLayout: true,
                padding: { top: 12 },
              }}
            />
          </div>
        </div>

        <section ref={outRef} aria-labelledby="output-h" className="scroll-mt-24 rounded-2xl border border-line bg-white">
          <div className="flex items-center gap-3 border-b border-line px-4 py-2.5">
            <h3 id="output-h" className="text-[13px] font-semibold">Output</h3>
            <div role="tablist" aria-label="Output" className="flex gap-1">
              {(["tests", "console"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={cn("h-7 rounded-full px-2.5 text-[12.5px] outline-none focus-visible:ring-4 focus-visible:ring-brand/20", tab === t ? "bg-paper-2 font-medium text-fg" : "text-fg-2 hover:text-fg")}
                >
                  {t === "tests" ? "Tests" : `Console${run?.logs.length ? ` (${run.logs.length})` : ""}`}
                </button>
              ))}
            </div>
            {run && !run.error && (
              <span className={cn("ml-auto text-[12.5px] font-medium tabular-nums", passed === run.outcomes.length ? "text-[#1f7a4d]" : "text-fg-2")} aria-live="polite">
                {passed} / {run.outcomes.length} passed
              </span>
            )}
          </div>
          <div className="px-4 py-3">
            {!run ? (
              <p className="text-[13px] text-fg-3">Run the examples to check your solution, then submit to run every test.</p>
            ) : tab === "console" ? (
              run.logs.length ? (
                <pre className="max-h-56 overflow-auto font-mono text-[12.5px] leading-relaxed text-fg-2">{run.logs.join("\n")}</pre>
              ) : (
                <p className="text-[13px] text-fg-3">Nothing was printed.</p>
              )
            ) : run.error ? (
              <p className="rounded-xl bg-peach/70 px-3.5 py-2.5 font-mono text-[12.5px] text-fg">{run.error}</p>
            ) : (
              <ul className="grid gap-1.5">
                {run.outcomes.map((o) => {
                  const tc = problem.tests[o.index];
                  return (
                    <li key={o.index} className="flex items-start gap-2.5 rounded-lg px-1 py-1 text-[12.5px]">
                      <span
                        role="img"
                        aria-label={o.passed ? "Passed" : "Failed"}
                        className={cn("mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full", o.passed ? "bg-[#1f7a4d] text-white" : "bg-peach text-[#b4233c]")}
                      >
                        {o.passed ? <Check className="size-2.5" /> : <X className="size-2.5" />}
                      </span>
                      <div className="min-w-0 flex-1 font-mono">
                        <div className="truncate text-fg">
                          {o.index < EXAMPLES ? "" : "Hidden · "}
                          {fnName(problem, lang)}({tc.args.map((a) => canonical(a)).join(", ")})
                        </div>
                        {!o.passed && (
                          <div className="text-fg-2">
                            {o.error ? o.error : <>got {describe(o.actual)} · expected {canonical(tc.expected)}</>}
                          </div>
                        )}
                      </div>
                      {o.ms != null && <span className="shrink-0 text-fg-3 tabular-nums">{o.ms < 1 ? "<1" : Math.round(o.ms)} ms</span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
