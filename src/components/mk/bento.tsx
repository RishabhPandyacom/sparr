import { Code2, Link2, Lock, Sparkles, FileText } from "lucide-react";
import { Reveal } from "./reveal";
import { SectionHead } from "./section-head";
import { cn } from "@/lib/utils";
import { SITE } from "@/lib/site";

const FORMATS = ["PDF", "Word", "Plain text", "Markdown", "HTML", "JSON"];
const ROLES = [
  "Software Engineering",
  "Data & Business Analytics",
  "Product Management",
  "Product Design / UX",
  "Marketing",
  "Finance & Accounting",
  "Consulting & Strategy",
  "Healthcare & Clinical",
  "Teaching & Education",
  "Operations & Supply Chain",
];

function Tile({
  className,
  title,
  body,
  icon: Icon,
  children,
  tone = "bg-white",
}: {
  className?: string;
  title: string;
  body: string;
  icon: typeof FileText;
  children?: React.ReactNode;
  tone?: string;
}) {
  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-[22px] p-7 shadow-[0_0_0_1px_var(--color-line),0_1px_2px_rgb(23_21_18/0.03)] transition-shadow duration-300 hover:shadow-[0_0_0_1px_var(--color-line-2),var(--shadow-lift)]",
        tone,
        className,
      )}
    >
      <span className={cn("flex size-9 items-center justify-center rounded-xl", tone.includes("text-white") ? "bg-white/10 text-white" : "bg-fg text-white")}>
        <Icon className="size-[18px]" strokeWidth={1.8} />
      </span>
      <h3 className="mt-5 text-[19px] font-semibold tracking-[-0.025em]">{title}</h3>
      <p className={cn("mt-1.5 max-w-[46ch] text-[15px] leading-[1.6]", tone.includes("text-white") ? "text-white/65" : "text-fg-2")}>
        {body}
      </p>
      {children && <div className="mt-6 flex-1">{children}</div>}
    </div>
  );
}

/** A tiny résumé page drawn with blocks, for the template tile. */
function Mini({ variant, tint }: { variant: number; tint: string }) {
  return (
    <div className="flex aspect-[3/4] w-full flex-col gap-1.5 rounded-md bg-white p-2 shadow-[0_0_0_1px_var(--color-line),0_6px_14px_-8px_rgb(23_21_18/0.25)] transition-transform duration-500 group-hover:-translate-y-1">
      <div className={cn("h-2 w-2/3 rounded-sm", tint)} />
      <div className="h-1 w-1/2 rounded-sm bg-line" />
      {variant === 1 ? (
        <div className="mt-1 flex flex-1 gap-1.5">
          <div className={cn("w-1/3 rounded-sm opacity-50", tint)} />
          <div className="flex flex-1 flex-col gap-1">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-0.5 rounded-sm bg-line-2" />
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-1 flex flex-1 flex-col gap-1">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className={cn("h-0.5 rounded-sm bg-line-2", i === 3 && "mt-1.5 h-1 w-1/3 bg-fg/70")} />
          ))}
        </div>
      )}
    </div>
  );
}

export function Bento() {
  return (
    <section id="features" className="scroll-mt-16 bg-paper py-24 lg:py-32">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <SectionHead
          eyebrow="Features"
          title={
            <>
              The small details are the <span className="serif italic text-brand">product.</span>
            </>
          }
          sub="Depth where it counts: styles, formats, roles, coding rounds and privacy controls that hold up when you actually use them."
        />

        <div className="mt-16 grid gap-4 md:grid-cols-6">
          <Reveal className="md:col-span-4">
            <Tile
              className="h-full"
              icon={FileText}
              title="38 résumé and CV styles"
              body="26 résumé and 12 CV styles from a single design system. Switch templates without retyping a word. Colour, type, density and margins are all adjustable."
            >
              <div className="grid grid-cols-4 gap-3">
                <Mini variant={0} tint="bg-brand" />
                <Mini variant={1} tint="bg-fg" />
                <Mini variant={0} tint="bg-[#e0663a]" />
                <Mini variant={1} tint="bg-[#1f9d75]" />
              </div>
            </Tile>
          </Reveal>

          <Reveal delay={0.06} className="md:col-span-2">
            <Tile
              className="h-full"
              tone="bg-lilac"
              icon={FileText}
              title="Export anywhere"
              body="Generated in your browser from one source, so formats never drift."
            >
              <div className="flex flex-wrap gap-2">
                {FORMATS.map((f) => (
                  <span key={f} className="rounded-full bg-white/80 px-3 py-1.5 text-[13px] font-medium shadow-[0_0_0_1px_rgb(91_61_245/0.15)]">
                    {f}
                  </span>
                ))}
              </div>
            </Tile>
          </Reveal>

          <Reveal className="md:col-span-2">
            <Tile
              className="h-full"
              tone="bg-night text-white"
              icon={Code2}
              title="Live coding rounds"
              body="Write JavaScript or Python in a real editor. Tests run in your browser."
            >
              <pre className="overflow-hidden rounded-lg bg-white/5 p-3.5 font-mono text-[12px] leading-[1.7] text-white/80 ring-1 ring-white/10">
                <span className="text-[#c9bcff]">function</span> twoSum(nums, target) {"{"}
                {"\n  "}
                <span className="text-[#c9bcff]">const</span> seen = <span className="text-[#c9bcff]">new</span> Map();
                {"\n  "}
                <span className="text-white/55">{"// one pass, O(n)"}</span>
                {"\n}"}
              </pre>
            </Tile>
          </Reveal>

          <Reveal delay={0.06} className="md:col-span-4">
            <Tile
              className="h-full"
              icon={Sparkles}
              title="Built around 24 role families"
              body="Skills, summaries and accomplishment patterns tuned to the role you're targeting, from software engineering to teaching, so suggestions fit your field."
            >
              <div className="flex flex-wrap gap-2">
                {ROLES.map((r, i) => (
                  <span
                    key={r}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-[13px] font-medium",
                      i % 5 === 0 ? "bg-brand-soft text-brand" : i % 5 === 1 ? "bg-peach" : i % 5 === 2 ? "bg-mint" : i % 5 === 3 ? "bg-sky" : "bg-butter",
                    )}
                  >
                    {r}
                  </span>
                ))}
                <span className="rounded-full px-3 py-1.5 text-[13px] font-medium text-fg-3 shadow-[0_0_0_1px_var(--color-line-2)]">
                  + 14 more
                </span>
              </div>
            </Tile>
          </Reveal>

          <Reveal className="md:col-span-4">
            <Tile
              className="h-full"
              icon={Lock}
              title="Private by design"
              body="Consent is captured at signup. Download everything we hold as JSON, or permanently delete your account and data from Settings, any time."
            >
              <div className="grid gap-2.5 sm:grid-cols-2">
                {["Row-level security on your data", "Export all your data as JSON", "One-click account deletion", "Nothing sold or shared"].map((t) => (
                  <div key={t} className="flex items-center gap-2.5 rounded-lg bg-paper px-3 py-2.5 text-[13.5px] font-medium text-fg-2">
                    <span className="size-1.5 rounded-full bg-brand" /> {t}
                  </div>
                ))}
              </div>
            </Tile>
          </Reveal>

          <Reveal delay={0.06} className="md:col-span-2">
            <Tile
              className="h-full"
              tone="bg-butter/60"
              icon={Link2}
              title="Share a live link"
              body="Publish a résumé at a public URL, and unpublish it any time."
            >
              <div className="truncate rounded-full bg-white px-4 py-2.5 font-mono text-[12.5px] text-fg-2 shadow-[0_0_0_1px_var(--color-line-2)]">
                {new URL(SITE.url).host}/r/maya-okafor
              </div>
            </Tile>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
