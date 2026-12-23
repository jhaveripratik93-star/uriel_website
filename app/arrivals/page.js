import Link from "next/link";
import { readDb } from "@/lib/db";
import PageHero from "@/components/PageHero";
import Carousel from "@/components/Carousel";
import ItemCard from "@/components/ItemCard";
import Reveal from "@/components/Reveal";
import SectionHeading from "@/components/SectionHeading";

export const dynamic = "force-dynamic";
export const metadata = { title: "New & Festive Arrivals | Uriel Diamonds" };

function Section({ id, eyebrow, title, intro, items, categories, emptyText, alt }) {
  const nameOf = (slug) => categories.find((c) => c.slug === slug)?.name;
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`block-pad scroll-mt-[76px] ${alt ? "alt" : ""}`}>
      <Reveal className="wrap">
        <SectionHeading id={`${id}-title`} eyebrow={eyebrow} title={title} intro={intro} className="mb-14" />
        {items.length === 0 ? (
          <p className="text-center text-ink-muted">{emptyText}</p>
        ) : (
          <Carousel label={typeof title === "string" ? title : id} perView={{ base: 1, sm: 2, lg: 3 }} autoplay={items.length > 3 ? 6000 : 0}>
            {items.map((it) => <ItemCard key={it.id} item={it} categoryName={nameOf(it.category)} />)}
          </Carousel>
        )}
      </Reveal>
    </section>
  );
}

export default async function Arrivals() {
  const db = await readDb();
  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "New & Festive" }]}
        eyebrow="Arrivals"
        title={<>New &amp; <em>festive</em> designs</>}
        intro="The latest pieces from Vinay's design table, and jewels made for celebrations."
      >
        <nav aria-label="On this page" className="mt-10 flex flex-wrap justify-center gap-2">
          <a href="#new" className="pill">New arrivals</a>
          <a href="#festive" className="pill">Festive collection</a>
        </nav>
      </PageHero>
      <Section
        id="new"
        eyebrow="Just designed"
        title={<>New <em>arrivals</em></>}
        intro="Fresh designs, ready to be made your own."
        items={db.items.filter((i) => i.isNew)}
        categories={db.categories}
        emptyText="New arrivals will appear here soon."
      />
      <Section
        id="festive"
        eyebrow="For celebrations"
        title={<>The festive <em>collection</em></>}
        intro="Pieces made for weddings, festivals and the days you will always remember."
        items={db.items.filter((i) => i.festive)}
        categories={db.categories}
        emptyText="The festive collection will appear here soon."
        alt
      />
      <section className="bg-ivory-200 py-24 text-center sm:py-[130px]">
        <div className="wrap">
          <span className="eyebrow">Bespoke</span>
          <h2 className="h2 mx-auto max-w-[760px]">Don&apos;t see your piece? <em>We&apos;ll design it.</em></h2>
          <Link href="/request" className="btn-ink mt-10">Request a design</Link>
        </div>
      </section>
    </>
  );
}
