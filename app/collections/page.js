import { readDb } from "@/lib/db";
import PageHero from "@/components/PageHero";
import CategoryTiles, { categoryCards } from "@/components/CategoryTiles";

export const dynamic = "force-dynamic";
export const metadata = { title: "Collections | Uriel Diamonds" };

export default async function Collections() {
  const db = await readDb();
  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "Collections" }]}
        eyebrow="The collections"
        title={<>Choose <em>your jewel</em></>}
        intro="Every piece can be made your own. Select a collection to see what Vinay has designed."
      />
      <section className="block-pad">
        <div className="wrap">
          <CategoryTiles cards={categoryCards(db)} large />
        </div>
      </section>
    </>
  );
}
