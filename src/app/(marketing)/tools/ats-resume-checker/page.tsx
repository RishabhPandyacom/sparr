import type { Metadata } from "next";
import { getTool } from "@/lib/marketing/tools";
import { ToolPage } from "@/components/mk/tools/tool-page";
import { AtsChecker } from "@/components/tools/ats-checker";

const tool = getTool("ats-resume-checker");

export const metadata: Metadata = {
  title: tool.metaTitle,
  description: tool.metaDescription,
  alternates: { canonical: "/tools/ats-resume-checker" },
  openGraph: { title: tool.metaTitle, description: tool.metaDescription, url: "/tools/ats-resume-checker" },
};

export default function Page() {
  return (
    <ToolPage tool={tool} privacy="Runs in your browser; nothing is uploaded.">
      <AtsChecker />
    </ToolPage>
  );
}
