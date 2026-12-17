import {
  Sun,
  FileText,
  Mail,
  MessageSquareCode,
  Briefcase,
  Calculator,
  Bell,
  CreditCard,
  Settings,
  Target,
  KanbanSquare,
  Plus,
  Wand2,
  FileUp,
  Mic,
  AudioLines,
  BookOpen,
  UsersRound,
  HandCoins,
  ChartNoAxesColumn,
  GraduationCap,
  Globe,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  /** Extra words the command palette matches on. */
  keywords?: string;
};

export type NavGroup = { label: string; items: NavItem[] };

/** The sidebar, grouped the way a job search actually runs. */
export const navGroups: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { title: "Today", href: "/dashboard", icon: Sun, keywords: "home dashboard overview" },
      { title: "Career plan", href: "/dashboard/career-plan", icon: Target, keywords: "readiness plan goal" },
      { title: "Insights", href: "/dashboard/insights", icon: ChartNoAxesColumn, keywords: "funnel analytics weekly review stats rates" },
      { title: "Cohort", href: "/dashboard/cohort", icon: GraduationCap, keywords: "class course university careers team placement report admin invite share" },
    ],
  },
  {
    label: "Search",
    items: [
      { title: "Applications", href: "/dashboard/applications", icon: KanbanSquare, keywords: "pipeline tracker jobs board kanban" },
      { title: "Network", href: "/dashboard/network", icon: UsersRound, keywords: "contacts people referral recruiter crm follow up" },
      { title: "Offers", href: "/dashboard/offers", icon: HandCoins, keywords: "compare offer package salary decide" },
    ],
  },
  {
    label: "Materials",
    items: [
      { title: "Résumés & CVs", href: "/dashboard/resumes", icon: FileText, keywords: "resume cv documents" },
      { title: "Cover letters", href: "/dashboard/cover-letters", icon: Mail, keywords: "letter" },
      { title: "Public profile", href: "/dashboard/profile", icon: Globe, keywords: "share page link portfolio about me website slug" },
    ],
  },
  {
    label: "Practice",
    items: [
      { title: "Mock interviews", href: "/dashboard/interviews", icon: MessageSquareCode, keywords: "interview practice coding mcq" },
      { title: "Practice room", href: "/dashboard/practice", icon: AudioLines, keywords: "rehearse answer speak voice star question" },
      { title: "Story bank", href: "/dashboard/stories", icon: BookOpen, keywords: "star stories examples behavioural competencies" },
      { title: "Salary negotiator", href: "/dashboard/salary-negotiator", icon: Calculator, keywords: "offer pay compensation negotiate" },
      { title: "Job board", href: "/dashboard/job-board", icon: Briefcase, badge: "Soon", keywords: "jobs listings" },
    ],
  },
];

/** Pinned to the bottom of the sidebar. */
export const accountItems: NavItem[] = [
  { title: "Notifications", href: "/dashboard/notifications", icon: Bell, keywords: "inbox alerts" },
  { title: "Plan & billing", href: "/dashboard/billing", icon: CreditCard, keywords: "upgrade subscription pro premium" },
  { title: "Settings", href: "/dashboard/settings", icon: Settings, keywords: "account profile privacy export delete" },
];

/** Flat list, kept for anything that only needs every destination. */
export const navItems: NavItem[] = [...navGroups.flatMap((g) => g.items), ...accountItems];

/** "Create" actions, shared by the ⌘K palette and the topbar's New menu. */
export const createActions: NavItem[] = [
  { title: "New résumé", href: "/dashboard/resumes/new", icon: Plus, keywords: "create resume cv template" },
  { title: "Draft a résumé from a role", href: "/dashboard/resumes/generate", icon: Wand2, keywords: "generate starter draft" },
  { title: "Import an existing résumé", href: "/dashboard/resumes/import", icon: FileUp, keywords: "paste upload parse" },
  { title: "New cover letter", href: "/dashboard/cover-letters/new", icon: Mail, keywords: "create letter" },
  { title: "Start a mock interview", href: "/dashboard/interviews/new", icon: Mic, keywords: "practice new interview" },
  { title: "Add a story", href: "/dashboard/stories?new=1", icon: BookOpen, keywords: "star example behavioural" },
  { title: "Practise an answer", href: "/dashboard/practice", icon: AudioLines, keywords: "rehearse question speak" },
  { title: "Add a contact", href: "/dashboard/network?new=1", icon: UsersRound, keywords: "person recruiter referral network" },
  { title: "Add a job", href: "/dashboard/applications?new=1", icon: KanbanSquare, keywords: "log application track paste posting" },
];

export function isActive(href: string, pathname: string) {
  return href === "/dashboard" ? pathname === "/dashboard" : pathname === href || pathname.startsWith(href + "/");
}
