"use client";

import Link from "next/link";
import { LogoMark } from "@/components/mk/logo";

/** The calm full-page state for a crash or a missing page, shared by error.tsx and not-found.tsx. */
export function ErrorView({
  code,
  title,
  body,
  onRetry,
  home = "/",
}: {
  code?: string;
  title: string;
  body: string;
  onRetry?: () => void;
  home?: string;
}) {
  const btn =
    "inline-flex h-10 items-center rounded-full px-5 text-sm font-medium outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/30";
  return (
    <main className="flex min-h-[70svh] flex-col items-center justify-center gap-6 bg-paper px-6 py-16 text-center">
      <Link href="/" aria-label="Sparr home">
        <LogoMark className="size-10" />
      </Link>
      <div>
        {code && <p className="text-[13px] font-semibold tracking-[0.14em] text-brand">{code}</p>}
        <h1 className="mt-2 text-balance text-[30px] font-semibold leading-tight tracking-[-0.035em] sm:text-[36px]">{title}</h1>
        <p className="mx-auto mt-3 max-w-[440px] text-pretty text-[15.5px] leading-[1.65] text-fg-2">{body}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {onRetry && (
          <button type="button" onClick={onRetry} className={`${btn} bg-fg text-white hover:bg-black`}>
            Try again
          </button>
        )}
        <Link href={home} className={`${btn} ${onRetry ? "border border-line-2 bg-white hover:bg-paper-2" : "bg-fg text-white hover:bg-black"}`}>
          {home === "/" ? "Back to home" : "Back to Today"}
        </Link>
      </div>
    </main>
  );
}
