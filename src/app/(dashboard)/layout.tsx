import Link from "next/link";
import { Bell } from "lucide-react";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { apiServer } from "@/lib/api/server";
import type { Application } from "@/lib/api/types";
import { Logo } from "@/components/mk/logo";
import { SidebarNav, type Usage } from "@/components/layout/sidebar-nav";
import { MobileNav } from "@/components/layout/mobile-nav";
import { AppFrame } from "@/components/layout/app-frame";
import { ReferralClaim } from "@/components/onboarding/referral-claim";
import { UserMenu } from "@/components/layout/user-menu";
import { NewMenu } from "@/components/layout/new-menu";
import {
  CommandPaletteProvider,
  CommandTrigger,
  type RecentDoc,
} from "@/components/layout/command-palette";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const supabase = await createClient();
  const [
    { data: profile },
    { count: unread },
    { data: credits },
    { data: sub },
    { data: resumes },
    { data: letters },
    jobs,
  ] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).single(),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_read", false),
    supabase
      .from("usage_credits")
      .select("interviews_used, interviews_limit")
      .eq("user_id", user.id)
      .order("period_start", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("user_subscriptions")
      .select("subscription_plans(slug, name)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("resumes")
      .select("id, title")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(6),
    supabase
      .from("cover_letters")
      .select("id, title")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(4),
    apiServer<Application[]>("/api/applications"),
  ]);

  const plan = sub?.subscription_plans as { slug?: string; name?: string } | null | undefined;
  const usage: Usage | null = credits
    ? {
        planName: plan?.name ?? "Free",
        planSlug: plan?.slug ?? "free",
        interviewsUsed: credits.interviews_used,
        interviewsLimit: credits.interviews_limit,
      }
    : null;
  const recent: RecentDoc[] = [
    ...(resumes ?? []).map((r) => ({ id: r.id, title: r.title, kind: "resume" as const })),
    ...(letters ?? []).map((l) => ({ id: l.id, title: l.title, kind: "letter" as const })),
    ...[...(jobs ?? [])]
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .slice(0, 40)
      .map((j) => ({ id: j.id, title: `${j.role} · ${j.company}`, kind: "job" as const, keywords: `${j.company} ${j.role} ${j.status} ${(j.tags ?? []).join(" ")}` })),
  ];
  const unreadCount = unread ?? 0;

  return (
    <CommandPaletteProvider recent={recent}>
      <ReferralClaim code={(user.user_metadata?.referral_code as string | undefined) ?? null} />
      <div className="flex min-h-svh bg-paper text-fg">
        <a
          href="#app-main"
          className="sr-only z-[60] rounded-lg bg-fg px-3 py-2 text-sm text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>

        <AppFrame
          sidebar={
            <aside className="fixed inset-y-0 left-0 hidden w-[248px] flex-col overflow-y-auto border-r border-line bg-[#f6f5f1] pt-4 pb-4 lg:flex">
              <div className="mb-6 px-5">
                <Logo href="/dashboard" />
              </div>
              <SidebarNav unread={unreadCount} usage={usage} />
            </aside>
          }
          topbar={
            <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-line bg-paper/85 px-4 backdrop-blur-md sm:px-6">
              <MobileNav unread={unreadCount} usage={usage} />
              <CommandTrigger className="ml-auto hidden w-full max-w-[340px] md:flex lg:ml-0" />
              <div className="ml-auto flex items-center gap-2">
                <NewMenu />
                <Link
                  href="/dashboard/notifications"
                  className="relative flex size-9 items-center justify-center rounded-full text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg"
                  aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
                >
                  <Bell className="size-4.5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-brand ring-2 ring-paper" />
                  )}
                </Link>
                <UserMenu email={user.email ?? ""} fullName={profile?.full_name} />
              </div>
            </header>
          }
        >
          {children}
        </AppFrame>
      </div>
    </CommandPaletteProvider>
  );
}
