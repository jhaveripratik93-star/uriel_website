import Link from "next/link";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/db";
import PageHero from "@/components/PageHero";
import ItemCard from "@/components/ItemCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { categories } = await readDb();
  const c = categories.find((x) => x.slug === params.slug);
  return { title: c ? `${c.name} | Uriel Diamonds` : "Collection | Uriel Diamonds" };
}

export default async function Category({ params }) {
  const db = await readDb();
  const category = db.categories.find((c) => c.slug === params.slug);
  if (!category) notFound();
  const items = db.items.filter((i) => i.category === category.slug);

  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "Collections", href: "/collections" }, { label: category.name }]}
        eyebrow="The collection"
        title={category.name}
        intro={category.description}
        image={category.image || items[0]?.images[0]}
      >
        <nav aria-label="Collections" className="mt-10 flex flex-wrap justify-center gap-2">
          {db.categories.map((c) => (
            <Link key={c.slug} href={`/collections/${c.slug}`} aria-current={c.slug === category.slug ? "page" : undefined} className="pill">
              {c.name}
            </Link>
          ))}
        </nav>
      </PageHero>

      <section className="block-pad !pt-16">
        <div className="wrap">
          <p className="mb-10 text-center text-[11px] font-semibold uppercase tracking-[0.24em] text-ink-muted">
            {items.length} {items.length === 1 ? "design" : "designs"}
          </p>
          {items.length === 0 ? (
            <div className="rounded-md border border-line bg-ivory-50 p-12 text-center">
              <h2 className="text-[26px]">New {category.name.toLowerCase()} are being designed.</h2>
              <Link href="/request" className="btn-ink mt-8">Request a bespoke piece</Link>
            </div>
          ) : (
            <ul className="grid list-none gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((it) => (
                <li key={it.id}><ItemCard item={it} categoryName={category.name} showCategory={false} /></li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
