import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "brand" | "secondary" | "ghost" | "inverse" | "onDark" | "outlineDark" | "ghostDark";
type Size = "md" | "lg";

const base =
  "group relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium tracking-[-0.01em] transition-[background,box-shadow,transform,color] duration-200 outline-none focus-visible:ring-4 focus-visible:ring-brand/30 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary:
    "bg-fg text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_1px_2px_rgb(23_21_18/0.2)] hover:bg-black",
  brand:
    "bg-brand text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_1px_2px_rgb(91_61_245/0.4),0_8px_20px_-6px_rgb(91_61_245/0.55)] hover:bg-brand-2",
  secondary:
    "bg-white text-fg shadow-[0_0_0_1px_var(--color-line-2),0_1px_2px_rgb(23_21_18/0.05)] hover:bg-paper-2",
  ghost: "text-fg-2 hover:bg-fg/5 hover:text-fg",
  inverse: "bg-white text-fg hover:bg-paper-2",
  onDark:
    "bg-white text-[#0a0a0d] shadow-[0_0_0_1px_rgb(255_255_255/0.4),0_10px_30px_-10px_rgb(255_255_255/0.45)] hover:bg-[#ececf1]",
  outlineDark:
    "bg-white/[0.04] text-white shadow-[0_0_0_1px_rgb(255_255_255/0.22)] hover:bg-white/10 focus-visible:ring-white/30",
  ghostDark: "text-white/75 hover:bg-white/10 hover:text-white focus-visible:ring-white/30",
};
const sizes: Record<Size, string> = {
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-[15px]",
};

type Props = {
  href?: string;
  variant?: Variant;
  size?: Size;
  arrow?: boolean;
  className?: string;
  children: React.ReactNode;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">;

export function MkButton({ href, variant = "primary", size = "md", arrow, className, children, ...rest }: Props) {
  const cls = cn(base, variants[variant], sizes[size], className);
  const inner = (
    <>
      {children}
      {arrow && (
        <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
      )}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  }
  return (
    <button className={cls} {...rest}>
      {inner}
    </button>
  );
}
