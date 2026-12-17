import { Reveal } from "./reveal";

const FACTS: [string, string][] = [
  ["38", "résumé and CV styles"],
  ["6", "export formats"],
  ["24", "role families"],
  ["3", "interview round types"],
];

export function FactsStrip() {
  return (
    <section aria-label="What's inside" className="bg-paper py-14 lg:py-20">
      <Reveal>
        <dl className="mx-auto grid max-w-[1000px] grid-cols-2 gap-y-8 px-5 sm:px-8 md:grid-cols-4">
          {FACTS.map(([n, l], i) => (
            <div
              key={l}
              className={"text-center " + (i > 0 ? "md:border-l md:border-line" : "")}
            >
              <dt className="sr-only">{l}</dt>
              <dd className="text-[44px] font-semibold leading-none tracking-[-0.05em] sm:text-[52px]">{n}</dd>
              <dd className="mt-2 text-[14px] text-fg-3">{l}</dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </section>
  );
}
