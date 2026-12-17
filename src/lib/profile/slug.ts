/** The address rules, mirrored from the API so the editor can say what is wrong as you type. */
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
export const RESERVED_SLUGS = ["admin", "api", "app", "dashboard", "login", "signup", "sparr", "settings", "help", "support", "www", "tools", "pricing"];

/** "Maya Okafor" → "maya-okafor". Empty when nothing usable is left. */
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

export function slugProblem(slug: string): string | null {
  if (!slug) return "Choose an address.";
  if (slug.length < 3) return "Use at least 3 characters.";
  if (slug.length > 40) return "Use 40 characters or fewer.";
  if (!SLUG_RE.test(slug)) return "Use lowercase letters, numbers and hyphens. Start and end with a letter or number.";
  if (RESERVED_SLUGS.includes(slug)) return "That address is reserved.";
  return null;
}

/** Skills typed as "SQL, Python; Tableau" → trimmed, de-duplicated (case-insensitive), at most 20. */
export function parseSkills(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(/[,;\n]/)) {
    const s = raw.trim().slice(0, 40);
    if (s && !out.some((x) => x.toLowerCase() === s.toLowerCase())) out.push(s);
  }
  return out.slice(0, 20);
}

/** Links must be http(s): the API enforces it, this tells you first. */
export function linkProblem(url: string): string | null {
  return /^https?:\/\/[^\s]{3,}$/i.test(url.trim()) ? null : "Use a full link starting with https://";
}
