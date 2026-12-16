"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { accountItems, isActive, navGroups, type NavItem } from "@/lib/nav";
import { cn } from "@/lib/utils";

export type Usage = {
  planName: string;
  planSlug: string;
  interviewsUsed: number;
  interviewsLimit: number;
};

export function SidebarNav({
  onNavigate,
  unread = 0,
  usage,
}: {
  onNavigate?: () => void;
  unread?: number;
  usage?: Usage | null;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <nav aria-label="Main" className="flex-1 space-y-5 px-3">
        {navGroups.map((group) => (
          <div key={group.label}>
            <div className="px-2.5 pb-1.5 text-[11.5px] font-medium text-fg-3">{group.label}</div>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <NavLink item={item} active={isActive(item.href, pathname)} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-6 space-y-3 px-3">
        {usage && <UsageCard usage={usage} onNavigate={onNavigate} />}
        <ul className="space-y-0.5" aria-label="Account">
          {accountItems.map((item) => (
            <li key={item.href}>
              <NavLink
                item={item}
                active={isActive(item.href, pathname)}
                onNavigate={onNavigate}
                count={item.href === "/dashboard/notifications" ? unread : 0}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function NavLink({
  item,
  active,
  onNavigate,
  count = 0,
}: {
  item: NavItem;
  active: boolean;
  onNavigate?: () => void;
  count?: number;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex h-8.5 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] transition-colors",
        active
          ? "bg-white font-medium text-fg shadow-[0_0_0_1px_var(--color-line),0_1px_2px_rgb(23_21_18/0.05)]"
          : "text-fg-2 hover:bg-fg/[0.045] hover:text-fg",
      )}
    >
      <Icon
        className={cn("size-4 shrink-0", active ? "text-brand" : "text-fg-3 group-hover:text-fg-2")}
        strokeWidth={2}
        aria-hidden
      />
      <span className="flex-1 truncate">{item.title}</span>
      {item.badge && (
        <span className="rounded-full bg-paper-2 px-1.5 py-px text-[10.5px] font-medium text-fg-3">{item.badge}</span>
      )}
      {count > 0 && (
        <span className="flex min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[10.5px] font-semibold text-white">
          {count > 9 ? "9+" : count}
          <span className="sr-only"> unread</span>
        </span>
      )}
    </Link>
  );
}

function UsageCard({ usage, onNavigate }: { usage: Usage; onNavigate?: () => void }) {
  const { interviewsUsed: used, interviewsLimit: limit } = usage;
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const left = Math.max(0, limit - used);
  return (
    <div className="rounded-xl border border-line bg-white p-3 shadow-[0_1px_2px_rgb(23_21_18/0.04)]">
      <div className="flex items-center justify-between text-[12.5px]">
        <span className="font-medium text-fg">{usage.planName} plan</span>
        {usage.planSlug === "free" && (
          <Link href="/dashboard/billing" onClick={onNavigate} className="font-medium text-brand-2 hover:underline">
            Upgrade
          </Link>
        )}
      </div>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-paper-2" aria-hidden>
        <div className={cn("h-full rounded-full", left === 0 ? "bg-[#d92d4b]" : "bg-brand")} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-[12px] text-fg-3">
        {used} of {limit} mock interviews used this month
      </p>
    </div>
  );
}
