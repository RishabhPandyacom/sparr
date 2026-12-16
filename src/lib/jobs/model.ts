/** Shared vocabulary for the job workspace: labels, tones and a blank record. */
import type { AppStatus, Application, WorkMode } from "@/lib/api/types";

export const STATUSES: { status: AppStatus; label: string; dot: string }[] = [
  { status: "wishlist", label: "Wishlist", dot: "bg-line-2" },
  { status: "applied", label: "Applied", dot: "bg-[#8f7cf8]" },
  { status: "interviewing", label: "Interviewing", dot: "bg-brand" },
  { status: "offer", label: "Offer", dot: "bg-[#1a7f4b]" },
  { status: "rejected", label: "Rejected", dot: "bg-[#d92d4b]" },
];

export const statusLabel = (s: AppStatus) => STATUSES.find((x) => x.status === s)?.label ?? s;
export const statusDot = (s: AppStatus) => STATUSES.find((x) => x.status === s)?.dot ?? "bg-line-2";

export const WORK_MODES: { value: WorkMode; label: string }[] = [
  { value: "onsite", label: "On-site" },
  { value: "hybrid", label: "Hybrid" },
  { value: "remote", label: "Remote" },
];
export const workModeLabel = (m: WorkMode | null) => WORK_MODES.find((x) => x.value === m)?.label ?? null;

export const PRIORITIES = [
  { value: 0, label: "No priority" },
  { value: 1, label: "Low" },
  { value: 2, label: "Medium" },
  { value: 3, label: "High" },
] as const;

export const SOURCES = ["Company site", "LinkedIn", "Seek", "Indeed", "Referral", "Careers fair", "Recruiter", "Other"];

export const CURRENCIES = ["AUD", "USD", "GBP", "EUR", "NZD", "CAD", "SGD", "INR"];

export function blankApplication(over: Partial<Application> = {}): Application {
  return {
    id: "",
    company: "",
    role: "",
    status: "wishlist",
    job_url: null,
    location: null,
    notes: null,
    applied_on: null,
    job_description: null,
    work_mode: null,
    source: null,
    salary_min: null,
    salary_max: null,
    currency: null,
    deadline: null,
    priority: 0,
    tags: [],
    resume_id: null,
    cover_letter_id: null,
    created_at: "",
    updated_at: "",
    ...over,
  };
}

/** "A$80k–95k", "US$120k", or null. Compact, for tables and cards. */
export function formatSalary(a: Pick<Application, "salary_min" | "salary_max" | "currency">): string | null {
  const { salary_min: lo, salary_max: hi } = a;
  if (lo == null && hi == null) return null;
  const sym: Record<string, string> = { AUD: "A$", USD: "US$", GBP: "£", EUR: "€", NZD: "NZ$", CAD: "C$", SGD: "S$", INR: "₹" };
  const pre = sym[a.currency ?? ""] ?? (a.currency ? `${a.currency} ` : "");
  const k = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));
  if (lo != null && hi != null) return lo === hi ? `${pre}${k(lo)}` : `${pre}${k(lo)}–${k(hi)}`;
  return lo != null ? `${pre}${k(lo)}+` : `up to ${pre}${k(hi!)}`;
}
