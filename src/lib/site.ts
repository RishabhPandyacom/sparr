/** Single source of truth for site-wide identity and SEO. */
export const SITE = {
  name: "Sparr",
  tagline: "The workspace for your job search",
  description:
    "Build an ATS-friendly résumé, practise mock interviews with scored feedback, track every application and know your salary range before you negotiate. One workspace for students and early-career job seekers.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://sparr-mu.vercel.app").replace(/\/$/, ""),
  locale: "en_US",
} as const;

/** Absolute URL for a path on this site. */
export function absoluteUrl(path = "/"): string {
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
}
