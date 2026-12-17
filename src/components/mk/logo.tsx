import Link from "next/link";
import { cn } from "@/lib/utils";

/** Three ascending steps: the career ladder, drawn as a mark. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8", className)}>
      <rect width="32" height="32" rx="9" fill="#171512" />
      <rect x="7" y="17" width="4.5" height="8" rx="1.6" fill="#fff" opacity=".55" />
      <rect x="13.75" y="12" width="4.5" height="13" rx="1.6" fill="#fff" opacity=".8" />
      <rect x="20.5" y="7" width="4.5" height="18" rx="1.6" fill="#fff" />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} aria-label="Sparr home" className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="text-[19px] font-semibold tracking-[-0.03em]">Sparr</span>
    </Link>
  );
}
