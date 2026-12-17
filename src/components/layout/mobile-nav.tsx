"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/mk/logo";
import { SidebarNav, type Usage } from "./sidebar-nav";
import { isFocusRoute } from "./app-frame";
import { cn } from "@/lib/utils";

/** Drawer navigation below `lg`, and on focus routes (the studio) at every width. */
export function MobileNav({ unread, usage }: { unread: number; usage: Usage | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close on route change, and lock page scroll while open.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const focus = isFocusRoute(pathname);

  return (
    <div className={cn("flex items-center gap-2", !focus && "lg:hidden")}>
      <button
        type="button"
        aria-label="Open navigation"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="flex size-9 items-center justify-center rounded-lg text-fg-2 hover:bg-fg/5"
      >
        <Menu className="size-5" />
      </button>
      <Logo href="/dashboard" className="[&_span]:hidden sm:[&_span]:inline" />
      {/* Portalled: the topbar's backdrop-filter would otherwise become the
          containing block for this fixed overlay and clip it to 56px. */}
      {open && createPortal(
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 bg-fg/25 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[min(300px,85vw)] flex-col overflow-y-auto border-r border-line bg-[#f6f5f1] pt-4 pb-4 shadow-window">
            <div className="mb-5 flex items-center justify-between px-5">
              <Logo href="/dashboard" />
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setOpen(false)}
                className="flex size-9 items-center justify-center rounded-lg text-fg-2 hover:bg-fg/5"
              >
                <X className="size-5" />
              </button>
            </div>
            <SidebarNav onNavigate={() => setOpen(false)} unread={unread} usage={usage} />
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
