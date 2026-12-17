import { SiteHeader } from "@/components/mk/site-header";
import { SiteFooter } from "@/components/mk/site-footer";
import { SmoothScroll } from "@/components/mk/smooth-scroll";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mk min-h-svh overflow-x-clip">
      <SmoothScroll />
      {/* Without JavaScript, scroll-reveal never fires: show everything instead. */}
      <noscript>
        <style>{`.mk [style*="opacity:0"]{opacity:1!important;transform:none!important}`}</style>
      </noscript>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-fg focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
    </div>
  );
}
