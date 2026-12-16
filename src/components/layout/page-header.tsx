export function PageHeader({
  title,
  description,
  eyebrow,
  children,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <span className="mb-1.5 block text-[13px] font-medium text-brand-2">
            {eyebrow}
          </span>
        )}
        <h1 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] text-fg sm:text-[32px]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-fg-2">{description}</p>
        )}
      </div>
      {children}
    </div>
  );
}

export function ComingSoon({ note }: { note?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center rounded-2xl border border-dashed border-line-2 bg-white/60 text-center">
      <p className="text-lg font-semibold tracking-[-0.01em]">Coming soon</p>
      <p className="mt-1 max-w-sm text-sm text-text-secondary">
        {note ?? "This part of Sparr is under construction."}
      </p>
    </div>
  );
}
