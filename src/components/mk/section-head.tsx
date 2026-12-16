import { cn } from "@/lib/utils";

export function SectionHead({
  eyebrow,
  title,
  sub,
  align = "center",
  dark,
  className,
}: {
  eyebrow: string;
  title: React.ReactNode;
  sub?: string;
  align?: "center" | "left";
  dark?: boolean;
  className?: string;
}) {
  return (
    <div className={cn(align === "center" ? "mx-auto text-center" : "text-left", "max-w-[760px]", className)}>
      <div className={cn("text-[12.5px] font-semibold uppercase tracking-[0.14em]", dark ? "text-[#b6a6ff]" : "text-brand")}>
        {eyebrow}
      </div>
      <h2
        className={cn(
          "mt-4 text-balance text-[34px] font-semibold leading-[1.06] tracking-[-0.04em] sm:text-[48px]",
          dark ? "text-white" : "text-fg",
        )}
      >
        {title}
      </h2>
      {sub && (
        <p className={cn("mt-5 text-pretty text-[17px] leading-[1.65] sm:text-[18px]", dark ? "text-white/65" : "text-fg-2")}>
          {sub}
        </p>
      )}
    </div>
  );
}
