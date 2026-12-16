import { Banknote, FileSearch, PenLine, Tags } from "lucide-react";
import type { ToolInfo, ToolSlug } from "@/lib/marketing/tools";
import { cn } from "@/lib/utils";

const ICON: Record<ToolSlug, typeof Banknote> = {
  "ats-resume-checker": FileSearch,
  "job-description-keyword-finder": Tags,
  "salary-calculator": Banknote,
  "cover-letter-generator": PenLine,
};

const TINT: Record<ToolInfo["tint"], string> = {
  mint: "bg-mint",
  sky: "bg-sky",
  butter: "bg-butter",
  lilac: "bg-lilac",
};

export function ToolIcon({ tool, className }: { tool: ToolInfo; className?: string }) {
  const Icon = ICON[tool.slug];
  return (
    <span className={cn("inline-flex size-10 items-center justify-center rounded-xl text-fg", TINT[tool.tint], className)}>
      <Icon className="size-[18px]" strokeWidth={1.8} aria-hidden />
    </span>
  );
}
