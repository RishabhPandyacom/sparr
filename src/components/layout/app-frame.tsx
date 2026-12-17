"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * The résumé studio gets the full width: it already has two rails of its own,
 * so the app sidebar folds into the menu button there.
 */
export const isFocusRoute = (path: string) => /^\/dashboard\/resumes\/[^/]+\/edit$/.test(path);

export function AppFrame({
  sidebar,
  topbar,
  children,
}: {
  sidebar: React.ReactNode;
  topbar: React.ReactNode;
  children: React.ReactNode;
}) {
  const focus = isFocusRoute(usePathname());
  return (
    <>
      {!focus && sidebar}
      {/* Main column.
          `min-w-0` matters: without it this flex item's automatic minimum size
          is its content width, so a wide child (the résumé studio, which is a
          fixed 8.5in page between two rails) pushes the whole column past the
          viewport and the right-hand rail ends up off-screen instead of the
          canvas scrolling. */}
      <div className={cn("flex min-w-0 flex-1 flex-col", !focus && "lg:pl-[248px]")}>
        {topbar}
        <main
          id="app-main"
          className={cn("flex-1", focus ? "px-0 py-0" : "px-4 py-6 sm:px-6 lg:px-10 lg:py-8")}
        >
          {children}
        </main>
      </div>
    </>
  );
}
