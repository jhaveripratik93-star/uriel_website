import Link from "next/link";
import { readDb } from "@/lib/db";
import Breadcrumb from "@/components/Breadcrumb";
import HomeHero from "@/components/HomeHero";
import PromoBanner from "@/components/PromoBanner";
import JourneyCard from "@/components/JourneyCard";
import Carousel from "@/components/Carousel";
import Reveal from "@/components/Reveal";
import SectionHeading from "@/components/SectionHeading";
import CategoryTiles, { categoryCards } from "@/components/CategoryTiles";

export const dynamic = "force-dynamic";

// Short reasons to trust the shop (engagengrow's "trust strip")
const trust = [
  { label: "Designed by Vinay", d: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" },
  { label: "Made to order", d: "M6 3h12l3 6-9 12L3 9Z M3 9h18" },
  { label: "Hand-crafted", d: "M20 6 9 17l-5-5" },
  { label: "Free consultation", d: "M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5Z" },
];

// How a bespoke piece is made (engagengrow's dark "loop" section)
const loop = [
  ["Share your idea", "A photo, a sketch or a few words"],
  ["Vinay designs", "Customised options made for you"],
  ["You choose", "Refine it together until it is right"],
  ["Hand-crafted", "Made in gold with chosen diamonds"],
  ["Yours forever", "Delivered, ready to be treasured"],
];

export default async function Home() {
  const db = await readDb();
  const newest = db.items.filter((i) => i.isNew);
  // If nothing is marked "new" yet, show the most recently added pieces instead.
  const items = (newest.length ? newest : db.items).slice(0, 10);
  const transformations = db.journeys.filter((j) => j.published).slice(0, 6);

  return (
    <>
      <Breadcrumb items={[{ label: "Home" }]} dark />
      <HomeHero home={db.site.home} items={items} categories={db.categories} />

      <section aria-label="Why Uriel" className="border-b border-line bg-ivory-50">
        <ul className="wrap grid list-none grid-cols-2 lg:grid-cols-4">
          {trust.map((t, i) => (
            <li
              key={t.label}
              className={`flex items-center gap-3 px-3 py-5 text-[13px] text-ink-soft sm:justify-center sm:py-[26px] sm:text-sm ${i % 2 === 1 ? "border-l border-line" : ""} ${i >= 2 ? "border-t border-line lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}
            >
              <svg viewBox="0 0 24 24" className="ico h-[22px] w-[22px] shrink-0 stroke-peacock-600" aria-hidden="true"><path d={t.d} /></svg>
              {t.label}
            </li>
          ))}
        </ul>
      </section>

      {/* The main highlight: how a client's idea becomes a finished piece */}
      {transformations.length > 0 && (
        <section aria-labelledby="transformations-title" className="block-pad">
          <Reveal className="wrap">
            <SectionHeading
              id="transformations-title"
              eyebrow="Design transformations"
              title={<>From a client&apos;s idea to <em>a finished jewel</em>.</>}
              intro="See what was asked, how Vinay reimagined it, and the jewel he created."
              className="mb-16"
            />
            <Carousel label="Design transformations" perView={{ base: 1 }} autoplay={transformations.length > 1 ? 11000 : 0}>
              {transformations.map((j) => <JourneyCard key={j.id} journey={j} />)}
            </Carousel>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
              <Link href="/transformations" className="btn-ink">View all transformations</Link>
              <Link href="/request" className="btn-line text-ink">Begin your own</Link>
            </div>
          </Reveal>
        </section>
      )}

      <section aria-labelledby="loop-title" className="dark on-dark block-pad">
        <Reveal className="wrap text-center">
          <span className="eyebrow">The bespoke process</span>
          <h2 id="loop-title" className="h2">How your jewel <em>comes to life</em></h2>
          <ol className="mt-16 grid list-none gap-9 lg:grid-cols-5 lg:gap-0">
            {loop.map(([t, d], i) => (
              <li key={t} className="relative px-5">
                {i > 0 && <span className="absolute left-0 top-7 hidden h-px w-full -translate-x-1/2 bg-peacock-400/30 lg:block" aria-hidden="true" />}
                <span className="relative z-[1] mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-peacock-400 bg-ink-900 font-serif text-[22px] text-peacock-400">{i + 1}</span>
                <strong className="mt-5 block font-serif text-[19px] font-medium text-ivory-50">{t}</strong>
                <span className="mt-1.5 block text-sm text-ivory-200/70">{d}</span>
              </li>
            ))}
          </ol>
        </Reveal>
      </section>

      <section aria-labelledby="collections-title" className="block-pad">
        <Reveal className="wrap">
          <SectionHeading
            id="collections-title"
            eyebrow="The collections"
            title={<>Crafted for <em>every moment</em></>}
            intro="Rings, earrings, chains and bracelets, each one ready to be made your own."
            className="mb-16"
          />
          <CategoryTiles cards={categoryCards(db)} />
        </Reveal>
      </section>

      {db.promo?.enabled && <PromoBanner promo={db.promo} />}
    </>
  );
}
