"use client";

/**
 * Runs a solution against test cases in the browser. Nothing is sent to a
 * server to execute.
 *
 * JavaScript runs in a fresh Web Worker per run (no DOM, no page state), which
 * is terminated on timeout, so an infinite loop can't freeze the page. Python
 * runs in a long-lived worker hosting Pyodide (CPython compiled to
 * WebAssembly), served from /pyodide by scripts/copy-pyodide.mjs. Loading it
 * takes a few seconds the first time; a timeout restarts it.
 */
import { matches, type Outcome } from "./grade";
import { fnName, type Json, type Language, type Problem } from "./problems";

export type RunResult = { outcomes: Outcome[]; logs: string[]; error?: string; timedOut?: boolean };

const JS_WORKER = `
const fmt = (v) => { try { return typeof v === "string" ? v : JSON.stringify(v); } catch { return String(v); } };
self.onmessage = (e) => {
  const { code, fn, tests } = e.data;
  const logs = [];
  const log = (...a) => { if (logs.length < 200) logs.push(a.map(fmt).join(" ")); };
  console.log = console.info = console.warn = console.error = console.debug = log;
  let f;
  try {
    f = new Function(code + "\\n;return typeof " + fn + " === 'function' ? " + fn + " : undefined;")();
  } catch (err) {
    postMessage({ error: (err && err.name ? err.name + ": " : "") + (err && err.message || String(err)), logs });
    return;
  }
  if (typeof f !== "function") { postMessage({ error: "Couldn't find a function called " + fn + ".", logs }); return; }
  const results = tests.map((t, index) => {
    const t0 = performance.now();
    try {
      const v = f(...structuredClone(t.args));
      let actual = null, missing = v === undefined;
      try { actual = v === undefined ? null : JSON.parse(JSON.stringify(v)); } catch { actual = String(v); }
      return { index, actual, missing, ms: performance.now() - t0 };
    } catch (err) {
      return { index, error: (err && err.name ? err.name + ": " : "") + (err && err.message || String(err)), ms: performance.now() - t0 };
    }
  });
  postMessage({ results, logs });
};`;

const PY_HARNESS = `
import json, sys, io, time
_out = io.StringIO()
_saved = sys.stdout
sys.stdout = _out
_res = {"results": []}
_ns = {"__name__": "__solution__"}
def _plain(o):
    if isinstance(o, (set, frozenset, tuple)):
        return list(o)
    return str(o)
try:
    exec(__src, _ns)
except BaseException as e:
    _res["error"] = f"{type(e).__name__}: {e}"
else:
    _f = _ns.get(__fn)
    if not callable(_f):
        _res["error"] = f"Couldn't find a function called {__fn}."
    else:
        for _i, _t in enumerate(json.loads(__tests)):
            _t0 = time.perf_counter()
            try:
                _v = _f(*_t["args"])
                _res["results"].append({"index": _i, "actual": json.loads(json.dumps(_v, default=_plain)), "missing": _v is None, "ms": (time.perf_counter() - _t0) * 1000})
            except BaseException as e:
                _res["results"].append({"index": _i, "error": f"{type(e).__name__}: {e}", "ms": (time.perf_counter() - _t0) * 1000})
sys.stdout = _saved
_res["logs"] = _out.getvalue().splitlines()[:200]
json.dumps(_res)
`;

const pyWorkerSource = (origin: string) => `
import { loadPyodide } from "${origin}/pyodide/pyodide.mjs";
const ready = loadPyodide({ indexURL: "${origin}/pyodide/" });
ready.then(() => postMessage({ ready: true }), (err) => postMessage({ ready: false, error: String(err && err.message || err) }));
self.onmessage = async (e) => {
  const py = await ready;
  const { code, fn, tests, harness } = e.data;
  py.globals.set("__src", code);
  py.globals.set("__fn", fn);
  py.globals.set("__tests", JSON.stringify(tests));
  try {
    postMessage(JSON.parse(py.runPython(harness)));
  } catch (err) {
    postMessage({ error: String(err && err.message || err), logs: [] });
  }
};`;

type Raw = { results?: { index: number; actual?: Json; missing?: boolean; error?: string; ms?: number }[]; logs?: string[]; error?: string };

function blobWorker(src: string, module = false) {
  const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
  const w = new Worker(url, module ? { type: "module" } : undefined);
  URL.revokeObjectURL(url);
  return w;
}

function withTimeout(worker: Worker, payload: unknown, ms: number): Promise<Raw | "timeout"> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve("timeout"), ms);
    worker.onmessage = (e) => {
      if (e.data && "ready" in e.data) return;
      clearTimeout(timer);
      resolve(e.data as Raw);
    };
    worker.onerror = (e) => {
      clearTimeout(timer);
      resolve({ error: e.message || "The code couldn't run." });
    };
    worker.postMessage(payload);
  });
}

// ── Python worker lifecycle ────────────────────────────────────────────────

let pyWorker: Worker | null = null;
let pyReady: Promise<void> | null = null;

/** Starts loading Python in the background. Resolves when it can run code. */
export function warmPython(): Promise<void> {
  if (pyReady) return pyReady;
  pyWorker = blobWorker(pyWorkerSource(window.location.origin), true);
  const w = pyWorker;
  pyReady = new Promise<void>((resolve, reject) => {
    w.onmessage = (e) => {
      if (e.data?.ready) resolve();
      else if (e.data && e.data.ready === false) reject(new Error(e.data.error ?? "Python failed to load."));
    };
    w.onerror = (e) => reject(new Error(e.message || "Python failed to load."));
  });
  pyReady.catch(() => resetPython());
  return pyReady;
}

function resetPython() {
  pyWorker?.terminate();
  pyWorker = null;
  pyReady = null;
}

// ── run ────────────────────────────────────────────────────────────────────

export async function runTests(problem: Problem, lang: Language, code: string, which: number[], timeoutMs = 4000): Promise<RunResult> {
  const tests = which.map((i) => problem.tests[i]);
  const fn = fnName(problem, lang);
  let raw: Raw | "timeout";

  if (lang === "javascript") {
    const w = blobWorker(JS_WORKER);
    raw = await withTimeout(w, { code, fn, tests }, timeoutMs);
    w.terminate();
  } else {
    try {
      await warmPython();
    } catch (e) {
      return { outcomes: [], logs: [], error: e instanceof Error ? e.message : "Python failed to load." };
    }
    raw = await withTimeout(pyWorker!, { code, fn, tests, harness: PY_HARNESS }, timeoutMs);
    if (raw === "timeout") resetPython();
  }

  if (raw === "timeout") {
    return { outcomes: [], logs: [], timedOut: true, error: `Stopped after ${timeoutMs / 1000} seconds. Check for a loop that never ends.` };
  }
  if (raw.error && !raw.results) return { outcomes: [], logs: raw.logs ?? [], error: raw.error };

  const outcomes: Outcome[] = (raw.results ?? []).map((r) => {
    const index = which[r.index];
    const tc = problem.tests[index];
    if (r.error) return { index, passed: false, error: r.error, ms: r.ms };
    const passed = matches(r.actual ?? null, tc.expected, problem.compare) && !(r.missing && tc.expected !== null);
    return { index, passed, actual: r.missing ? null : r.actual, ms: r.ms };
  });
  return { outcomes, logs: raw.logs ?? [] };
}
