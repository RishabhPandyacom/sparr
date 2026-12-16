import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { toolHref, type ToolInfo } from "@/lib/marketing/tools";
import { ToolIcon } from "./tool-icon";

export function ToolCard({ tool, headingLevel = "h3" }: { tool: ToolInfo; headingLevel?: "h2" | "h3" }) {
  const H = headingLevel;
  return (
    <Link
      href={toolHref(tool.slug)}
      className="group flex h-full flex-col rounded-[22px] bg-white p-6 shadow-[0_0_0_1px_var(--color-line)] transition-shadow duration-300 hover:shadow-[0_0_0_1px_var(--color-line-2),0_12px_32px_-12px_rgb(23_21_18/0.18)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/30"
    >
      <ToolIcon tool={tool} />
      <H className="mt-5 text-[19px] font-semibold tracking-[-0.025em] text-fg">{tool.name}</H>
      <p className="mt-2 flex-1 text-[15px] leading-[1.6] text-fg-2">{tool.lede}</p>
      <span className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-medium text-fg">
        Open the tool
        <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
