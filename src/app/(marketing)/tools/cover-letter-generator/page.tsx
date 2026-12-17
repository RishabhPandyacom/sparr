import type { Metadata } from "next";
import { getTool } from "@/lib/marketing/tools";
import { ToolPage } from "@/components/mk/tools/tool-page";
import { CoverLetterTool } from "@/components/tools/cover-letter-tool";

const tool = getTool("cover-letter-generator");

export const metadata: Metadata = {
  title: tool.metaTitle,
  description: tool.metaDescription,
  alternates: { canonical: "/tools/cover-letter-generator" },
  openGraph: { title: tool.metaTitle, description: tool.metaDescription, url: "/tools/cover-letter-generator" },
};

export default function Page() {
  return (
    <ToolPage tool={tool} privacy="Runs in your browser; nothing is uploaded.">
      <CoverLetterTool />
    </ToolPage>
  );
}
