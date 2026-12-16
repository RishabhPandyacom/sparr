import type { Metadata } from "next";
import { getTool } from "@/lib/marketing/tools";
import { ToolPage } from "@/components/mk/tools/tool-page";
import { SalaryTool } from "@/components/salary/salary-tool";

const tool = getTool("salary-calculator");

export const metadata: Metadata = {
  title: tool.metaTitle,
  description: tool.metaDescription,
  alternates: { canonical: "/tools/salary-calculator" },
  openGraph: { title: tool.metaTitle, description: tool.metaDescription, url: "/tools/salary-calculator" },
};

export default function Page() {
  return (
    <ToolPage tool={tool} privacy="Nothing you enter is stored.">
      <SalaryTool mode="public" />
    </ToolPage>
  );
}
