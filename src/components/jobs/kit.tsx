import { cn } from "@/lib/utils";

/** Small building blocks shared by the job workspace screens. */

export const inputCls =
  "h-9 w-full rounded-lg border border-line-2 bg-white px-3 text-sm text-fg shadow-[0_1px_2px_rgb(23_21_18/0.04)] outline-none transition-colors placeholder:text-fg-3 focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15 disabled:opacity-60";

export const ghostInputCls =
  "h-8 w-full rounded-md border border-transparent bg-transparent px-2 text-sm text-fg outline-none transition-colors placeholder:text-fg-3 hover:bg-paper-2 focus-visible:border-brand focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-brand/15";

export function Panel({
  title,
  icon: Icon,
  action,
  children,
  className,
  id,
}: {
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  const hid = id ? `${id}-h` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={hid}
      className={cn("min-w-0 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgb(23_21_18/0.04)]", className)}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id={hid} className="flex items-center gap-2 text-[15px] font-semibold">
          {Icon && <Icon className="size-4 text-fg-3" />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Hint({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line-2 bg-paper/60 px-4 py-3 text-sm text-fg-3">{children}</p>;
}

export function MiniButton({
  className,
  tone = "ghost",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "ghost" | "solid" | "outline" }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/25 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-3.5",
        tone === "solid" && "bg-fg text-white hover:bg-black",
        tone === "outline" && "border border-line-2 bg-white text-fg hover:bg-paper",
        tone === "ghost" && "text-fg-2 hover:bg-paper-2 hover:text-fg",
        className,
      )}
    />
  );
}
