/** A static accordion of questions, for pages that carry their own FAQPage structured data. */
export function FaqBlock({ id, heading, items }: { id: string; heading: string; items: readonly { q: string; a: string }[] }) {
  return (
    <section aria-labelledby={id} className="py-20 lg:py-24">
      <div className="mx-auto grid max-w-[1160px] gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <h2 id={id} className="text-[28px] font-semibold tracking-[-0.035em] text-fg sm:text-[34px]">
          {heading}
        </h2>
        <div className="divide-y divide-line rounded-[22px] bg-white px-2 shadow-[0_0_0_1px_var(--color-line)]">
          {items.map((f) => (
            <details key={f.q} className="group px-5">
              <summary className="cursor-pointer py-5 text-[16px] font-medium tracking-[-0.015em] text-fg outline-none focus-visible:text-brand">
                {f.q}
              </summary>
              <p className="-mt-1 pb-6 pr-6 text-[15px] leading-[1.7] text-fg-2">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
