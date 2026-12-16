"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Briefcase, CornerDownLeft, FileText, Mail, Search } from "lucide-react";
import { accountItems, createActions, navGroups, type NavItem } from "@/lib/nav";
import { cn } from "@/lib/utils";

export type RecentDoc = { id: string; title: string; kind: "resume" | "letter" | "job"; keywords?: string };

type Command = NavItem & { group: string };

type Ctx = { open: () => void };
const PaletteContext = createContext<Ctx>({ open: () => {} });
export const useCommandPalette = () => useContext(PaletteContext);

/** Score a command against the query: 0 means no match. Pure, so it is tested. */
export function scoreCommand(cmd: Pick<NavItem, "title" | "keywords">, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const title = cmd.title.toLowerCase();
  const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
  const hay = fold(`${title} ${cmd.keywords ?? ""}`.toLowerCase());
  const tokens = fold(q).split(/\s+/);
  if (!tokens.every((t) => hay.includes(t))) return 0;
  if (fold(title).startsWith(tokens[0])) return 3;
  if (fold(title).includes(tokens[0])) return 2;
  return 1;
}

export function CommandPaletteProvider({
  recent,
  children,
}: {
  recent: RecentDoc[];
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const value = useMemo(() => ({ open: () => setOpen(true) }), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <PaletteContext.Provider value={value}>
      {children}
      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-fg/20 backdrop-blur-[2px] transition-opacity duration-150 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
          <DialogPrimitive.Popup
            aria-label="Command menu"
            className="fixed top-[12vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-[600px] -translate-x-1/2 overflow-hidden rounded-2xl border border-line bg-white shadow-window outline-none transition-[opacity,transform] duration-150 data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0"
          >
            {open && <Palette recent={recent} onDone={() => setOpen(false)} />}
          </DialogPrimitive.Popup>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </PaletteContext.Provider>
  );
}

function Palette({ recent, onDone }: { recent: RecentDoc[]; onDone: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const all = useMemo<Command[]>(() => {
    const docs: Command[] = recent
      .filter((d) => d.kind !== "job")
      .map((d) => ({
        title: d.title || "Untitled",
        href: d.kind === "resume" ? `/dashboard/resumes/${d.id}/edit` : `/dashboard/cover-letters/${d.id}/edit`,
        icon: d.kind === "resume" ? FileText : Mail,
        keywords: d.kind === "resume" ? "resume cv document" : "cover letter",
        group: "Recent documents",
      }));
    const jobs: Command[] = recent
      .filter((d) => d.kind === "job")
      .map((d) => ({
        title: d.title,
        href: `/dashboard/applications/${d.id}`,
        icon: Briefcase,
        keywords: `job application ${d.keywords ?? ""}`,
        group: "Jobs",
      }));
    return [
      ...createActions.map((a) => ({ ...a, group: "Create" })),
      ...navGroups.flatMap((g) => g.items.map((i) => ({ ...i, group: "Go to" }))),
      ...accountItems.map((i) => ({ ...i, group: "Go to" })),
      ...docs,
      ...jobs,
    ];
  }, [recent]);

  const results = useMemo(() => {
    const scored = all
      .map((c, order) => ({ c, s: scoreCommand(c, query), order }))
      .filter((x) => x.s > 0);
    if (query.trim()) {
      scored.sort((a, b) => b.s - a.s || a.order - b.order);
      return scored.map((x) => x.c);
    }
    // Unfiltered, show only the five most recent jobs; typing searches all of them.
    let jobs = 0;
    return scored.map((x) => x.c).filter((c) => c.group !== "Jobs" || jobs++ < 5);
  }, [all, query]);

  const active = Math.min(index, Math.max(results.length - 1, 0));

  const run = useCallback(
    (cmd: Command | undefined) => {
      if (!cmd) return;
      onDone();
      router.push(cmd.href);
    },
    [onDone, router],
  );

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => (results.length ? (Math.min(i, results.length - 1) + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => (results.length ? (Math.min(i, results.length - 1) - 1 + results.length) % results.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(results[active]);
    }
  }

  let lastGroup = "";
  return (
    <div onKeyDown={onKeyDown}>
      <DialogPrimitive.Title className="sr-only">Command menu</DialogPrimitive.Title>
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search className="size-4 shrink-0 text-fg-3" aria-hidden />
        <input
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          placeholder="Search pages, documents and actions…"
          className="h-13 w-full bg-transparent text-[15px] text-fg outline-none placeholder:text-fg-3"
          role="combobox"
          aria-expanded="true"
          aria-controls="cmdk-list"
          aria-activedescendant={results[active] ? `cmdk-${active}` : undefined}
          aria-autocomplete="list"
        />
        <kbd className="hidden rounded-md border border-line bg-paper px-1.5 py-0.5 font-mono text-[11px] text-fg-3 sm:block">
          Esc
        </kbd>
      </div>
      <div
        ref={listRef}
        id="cmdk-list"
        role="listbox"
        aria-label="Results"
        className="max-h-[min(60vh,420px)] overflow-y-auto overscroll-contain p-2"
      >
        {results.length === 0 && (
          <p className="px-3 py-10 text-center text-sm text-fg-3">
            Nothing matches “{query}”.
          </p>
        )}
        {results.map((cmd, i) => {
          const header = cmd.group !== lastGroup ? cmd.group : null;
          lastGroup = cmd.group;
          const Icon = cmd.icon;
          return (
            <div key={`${cmd.group}-${cmd.href}`}>
              {header && (
                <div className="px-3 pt-3 pb-1.5 text-[11.5px] font-medium text-fg-3 first:pt-1">
                  {header}
                </div>
              )}
              <div
                id={`cmdk-${i}`}
                data-index={i}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => i !== active && setIndex(i)}
                onClick={() => run(cmd)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-fg-2",
                  i === active && "bg-paper-2 text-fg",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-lg border border-line bg-white",
                    i === active && "border-line-2",
                  )}
                >
                  <Icon className="size-3.5" aria-hidden />
                </span>
                <span className="flex-1 truncate">{cmd.title}</span>
                {cmd.badge && (
                  <span className="rounded-full bg-paper-2 px-2 py-0.5 text-[11px] text-fg-3">{cmd.badge}</span>
                )}
                {i === active && <CornerDownLeft className="size-3.5 text-fg-3" aria-hidden />}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 border-t border-line bg-paper px-4 py-2.5 text-[11.5px] text-fg-3">
        <span><Kbd>↑</Kbd> <Kbd>↓</Kbd> to move</span>
        <span><Kbd>↵</Kbd> to open</span>
        <span className="ml-auto"><Kbd>⌘</Kbd> <Kbd>K</Kbd> anywhere</span>
      </div>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex min-w-5 items-center justify-center rounded border border-line bg-white px-1 font-mono text-[10.5px] text-fg-2">
      {children}
    </kbd>
  );
}

/** The search field in the topbar: opens the palette. */
export function CommandTrigger({ className }: { className?: string }) {
  const { open } = useCommandPalette();
  return (
    <button
      type="button"
      onClick={open}
      className={cn(
        "flex h-9 items-center gap-2.5 rounded-full border border-line bg-white pr-2 pl-3.5 text-sm text-fg-3 shadow-[0_1px_2px_rgb(23_21_18/0.04)] transition-colors hover:border-line-2 hover:text-fg-2",
        className,
      )}
    >
      <Search className="size-4" aria-hidden />
      <span className="flex-1 text-left">Search or jump to…</span>
      <kbd className="rounded-md border border-line bg-paper px-1.5 py-0.5 font-mono text-[11px]">⌘K</kbd>
    </button>
  );
}
