import Link from "next/link";
import AutoScroll from "./AutoScroll";
import Showcase from "./Showcase";

// Dark radial hero (engagengrow style): the owner's information on the left, newly designed pieces on the right.
export default function HomeHero({ home, items, categories }) {
  const nameOf = (slug) => categories.find((c) => c.slug === slug)?.name;
  const showcase = items.map((it) => ({ ...it, categoryName: nameOf(it.category) }));
  const [first, ...rest] = home.headline.split(/,\s*/);

  return (
    <section className="hero-bg on-dark overflow-hidden">
      <div className="wrap grid items-center gap-14 pb-24 pt-16 sm:pt-20 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:pb-28">
        <div className="animate-fade-up">
          {home.eyebrow && <span className="eyebrow">{home.eyebrow}</span>}
          <h1 className="h1 mt-5">
            {rest.length ? <>{first}, <em>{rest.join(", ")}</em></> : home.headline}
          </h1>
          {home.text && <p className="lead">{home.text}</p>}

          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
            {home.ctaLabel && home.ctaLink && <Link href={home.ctaLink} className="btn-peacock">{home.ctaLabel}</Link>}
            <Link href="/transformations" className="btn-line text-ivory-100">See transformations</Link>
          </div>

          {home.updates.length > 0 && (
            <div className="mt-12 max-w-[480px] rounded-md border border-peacock-400/30 bg-ink-950/50">
              <p className="flex items-center gap-2.5 border-b border-peacock-400/20 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-peacock-400">
                <span className="h-1.5 w-1.5 rounded-full bg-peacock-400" aria-hidden="true" />
                Latest from the atelier
              </p>
              <AutoScroll label="Latest updates" className="h-[128px] [mask-image:linear-gradient(to_bottom,transparent,black_14%,black_86%,transparent)]">
                <ul className="divide-y divide-white/[.06] px-5 py-2">
                  {home.updates.map((u, i) => (
                    <li key={i} className="py-3 text-[14.5px] leading-relaxed text-ivory-200/85">{u}</li>
                  ))}
                </ul>
              </AutoScroll>
            </div>
          )}
        </div>

        <div className="min-w-0 animate-fade-up [animation-delay:150ms]">
          <div className="mb-4 flex items-baseline justify-between">
            <span className="eyebrow">Newly designed</span>
            <Link href="/arrivals" className="link-arrow">View all</Link>
          </div>
          {showcase.length ? (
            <Showcase items={showcase} />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-[28px] border border-peacock-400/40 text-ivory-200/70">Fresh designs are on their way.</div>
          )}
        </div>
      </div>
    </section>
  );
}
