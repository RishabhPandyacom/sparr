import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, MapPin } from "lucide-react";
import { PUBLIC_API_URL } from "@/lib/api/public";
import type { PublicProfileView } from "@/lib/api/types";

/**
 * A person's opt-in public page. The API only returns it while the owner has
 * it published (a database policy, checked again in the API), and the response
 * never carries the owner's id, email or anything else from their account.
 */
export const dynamic = "force-dynamic";

async function load(slug: string): Promise<PublicProfileView | null> {
  try {
    const res = await fetch(`${PUBLIC_API_URL}/api/public/profile/${encodeURIComponent(slug)}`, { cache: "no-store" });
    return res.ok ? ((await res.json()) as PublicProfileView) : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await load(slug);
  if (!p) return { title: "Not found", robots: { index: false, follow: false } };
  return {
    title: p.headline ? `${p.display_name} · ${p.headline}` : p.display_name,
    description: (p.about ?? p.headline ?? undefined)?.slice(0, 160),
    robots: p.indexable ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function PublicProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await load(slug);
  if (!p) notFound();

  return (
    <main className="min-h-screen bg-paper px-4 py-12 sm:py-20">
      <article className="mx-auto max-w-2xl rounded-3xl border border-line bg-white p-8 shadow-[0_1px_2px_rgb(23_21_18/0.04)] sm:p-12">
        <header className="flex items-center gap-4">
          <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-full bg-brand-soft text-2xl font-semibold text-brand">
            {p.display_name.trim()[0]?.toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="text-balance text-[28px] font-semibold leading-tight tracking-[-0.03em]">{p.display_name}</h1>
            {p.headline && <p className="mt-1 text-[15px] text-fg-2">{p.headline}</p>}
            {p.location && (
              <p className="mt-1 flex items-center gap-1 text-sm text-fg-3">
                <MapPin className="size-3.5" aria-hidden /> {p.location}
              </p>
            )}
          </div>
        </header>

        {p.about && (
          <section aria-labelledby="about-h" className="mt-8">
            <h2 id="about-h" className="text-[13px] font-medium uppercase tracking-wide text-fg-3">
              About
            </h2>
            <p className="mt-2 whitespace-pre-line text-[15.5px] leading-relaxed text-fg">{p.about}</p>
          </section>
        )}

        {p.skills.length > 0 && (
          <section aria-labelledby="skills-h" className="mt-8">
            <h2 id="skills-h" className="text-[13px] font-medium uppercase tracking-wide text-fg-3">
              Skills
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {p.skills.map((s) => (
                <li key={s} className="rounded-full bg-paper-2 px-3 py-1 text-sm text-fg-2">
                  {s}
                </li>
              ))}
            </ul>
          </section>
        )}

        {(p.links.length > 0 || p.resume_slug) && (
          <nav aria-label="Links" className="mt-8 flex flex-wrap gap-2">
            {p.resume_slug && (
              <Link href={`/r/${p.resume_slug}`} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-fg px-5 text-sm font-medium text-white hover:bg-black">
                View résumé
              </Link>
            )}
            {p.links.map((l) => (
              <a
                key={l.url}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-2 bg-white px-4 text-sm font-medium hover:bg-paper"
              >
                {l.label} <ExternalLink className="size-3.5 text-fg-3" aria-hidden />
              </a>
            ))}
          </nav>
        )}
      </article>
      <p className="mt-6 text-center text-[13px] text-fg-3">
        Made with{" "}
        <Link href="/" className="font-medium text-fg-2 underline underline-offset-2">
          Sparr
        </Link>
      </p>
    </main>
  );
}
