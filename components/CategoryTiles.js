import Link from "next/link";

/**
 * Category cards in engagengrow's ".grid" style: a 1px-line grid of tiles, each with a photo,
 * a serif name, a short text and an arrow link.
 * cards: [{ slug, name, description, cover, count }]
 * large: two per row with taller photos (Collections page).
 */
export default function CategoryTiles({ cards, large = false }) {
  return (
    <ul className={`grid list-none gap-px overflow-hidden rounded-md border border-line bg-line ${large ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-4"}`}>
      {cards.map((c) => (
        <li key={c.slug} className="bg-ivory-50 transition-colors duration-200 hover:bg-white">
          <Link href={`/collections/${c.slug}`} className="group flex h-full flex-col no-underline">
            <div className="overflow-hidden">
              {c.cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.cover} alt="" loading="lazy" className={`w-full object-cover transition duration-700 group-hover:scale-105 ${large ? "aspect-[16/10]" : "aspect-[4/3]"}`} />
              ) : (
                <div className={`bg-ivory-200 ${large ? "aspect-[16/10]" : "aspect-[4/3]"}`} />
              )}
            </div>
            <div className={`flex flex-1 flex-col ${large ? "p-9" : "p-7"}`}>
              <h3 className={large ? "text-[30px]" : "text-[22px]"}>{c.name}</h3>
              {c.description && <p className="mt-2 text-[14.5px] text-ink-muted">{c.description}</p>}
              <span className="link-arrow mt-auto pt-5">
                {typeof c.count === "number" ? `${c.count} ${c.count === 1 ? "design" : "designs"}` : "Discover"}
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// Picks a cover photo for each category: its own cover, else its first piece's photo.
export function categoryCards(db) {
  return db.categories.map((c) => {
    const inCat = db.items.filter((i) => i.category === c.slug);
    return { ...c, count: inCat.length, cover: c.image || inCat[0]?.images[0] || "" };
  });
}
