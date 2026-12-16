import type { Metadata } from "next";
import { getTool } from "@/lib/marketing/tools";
import { ToolPage } from "@/components/mk/tools/tool-page";
import { KeywordFinder } from "@/components/tools/keyword-finder";

const tool = getTool("job-description-keyword-finder");

export const metadata: Metadata = {
  title: tool.metaTitle,
  description: tool.metaDescription,
  alternates: { canonical: "/tools/job-description-keyword-finder" },
  openGraph: { title: tool.metaTitle, description: tool.metaDescription, url: "/tools/job-description-keyword-finder" },
};

export default function Page() {
  return (
    <ToolPage tool={tool} privacy="Runs in your browser; nothing is uploaded.">
      <KeywordFinder />
    </ToolPage>
  );
}
