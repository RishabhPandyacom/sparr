"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Logo } from "./logo";
import { MkButton } from "./mk-button";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

const NAV = [
  { href: "/#product", label: "Product" },
  { href: "/#features", label: "Features" },
  { href: "/tools", label: "Free tools" },
  { href: "/pricing", label: "Pricing" },
];

export function HeaderShell() {
  const [signedIn, setSignedIn] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  // Session is read from the auth cookie in the browser (no network call), which
  // keeps every marketing page statically rendered and CDN-cacheable.
  useEffect(() => {
    let cancelled = false;
    try {
      createClient()
        .auth.getSession()
        .then(({ data }) => {
          if (!cancelled) setSignedIn(!!data.session);
        })
        .catch(() => {});
    } catch {
      /* env not configured: stay signed-out */
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-[background,box-shadow] duration-300",
        scrolled || open
          ? "bg-paper/90 shadow-[0_1px_0_var(--color-line)] backdrop-blur-xl backdrop-saturate-150"
          : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav aria-label="Primary" className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="rounded-full px-3.5 py-2 text-[14px] font-medium text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto mr-1 hidden items-center gap-2 md:flex lg:mr-0">
          {signedIn ? (
            <MkButton href="/dashboard" variant="primary">
              Open dashboard
            </MkButton>
          ) : (
            <>
              <MkButton href="/login" variant="ghost">
                Log in
              </MkButton>
              <MkButton href="/signup" variant="primary">
                Get started free
              </MkButton>
            </>
          )}
        </div>
        <button
          type="button"
          className="flex size-10 items-center justify-center rounded-full text-fg hover:bg-fg/5 lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t border-line bg-paper lg:hidden">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-1 px-5 pb-6 pt-3">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-[17px] font-medium tracking-[-0.02em] hover:bg-fg/5"
              >
                {n.label}
              </Link>
            ))}
            <div className="mt-3 flex flex-col gap-2">
              {signedIn ? (
                <MkButton href="/dashboard" size="lg">
                  Open dashboard
                </MkButton>
              ) : (
                <>
                  <MkButton href="/signup" size="lg">
                    Get started free
                  </MkButton>
                  <MkButton href="/login" size="lg" variant="secondary">
                    Log in
                  </MkButton>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
