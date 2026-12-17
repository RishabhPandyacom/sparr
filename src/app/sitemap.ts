import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";
import { TOOLS, toolHref } from "@/lib/marketing/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/pricing"), lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: absoluteUrl("/features"), lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/campus"), lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/tools"), lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    ...TOOLS.map((t) => ({ url: absoluteUrl(toolHref(t.slug)), lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: absoluteUrl("/waitlist"), lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/privacy"), lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];
}
