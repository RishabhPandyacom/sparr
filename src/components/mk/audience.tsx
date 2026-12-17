import { Reveal } from "./reveal";
import { SectionHead } from "./section-head";

const CARDS = [
  {
    tone: "bg-sky",
    who: "Students and new grads",
    body: "Turn coursework, projects and part-time work into a résumé that reads like experience, then practise the interviews before the pressure is real.",
  },
  {
    tone: "bg-peach",
    who: "Career switchers",
    body: "See which of your skills map to the new role family, what's missing, and how to word transferable experience without overselling it.",
  },
  {
    tone: "bg-mint",
    who: "International students",
    body: "Pronouns, chosen names and clear plain-language feedback, with export formats that work across the job boards you'll meet.",
  },
  {
    tone: "bg-butter",
    who: "Returning to work",
    body: "Rebuild a confident narrative after a break, and keep each application organised while you find your pace again.",
  },
];

export function Audience() {
  return (
    <section className="bg-paper py-8 lg:py-16">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <SectionHead
          eyebrow="Who it's for"
          title={
            <>
              Built for the first job, the next job, and the <span className="serif italic text-brand">big pivot.</span>
            </>
          }
        />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CARDS.map((c, i) => (
            <Reveal key={c.who} delay={i * 0.06} className="h-full">
              <div className={`${c.tone} flex h-full flex-col rounded-[22px] p-7`}>
                <h3 className="text-[19px] font-semibold leading-tight tracking-[-0.025em]">{c.who}</h3>
                <p className="mt-3 text-[15px] leading-[1.65] text-fg/75">{c.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
