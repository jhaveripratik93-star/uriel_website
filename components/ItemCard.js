import Link from "next/link";
import { ViewableImage } from "./Viewer";

const TYPE_BY_SLUG = { rings: "Ring", earrings: "Earrings", chains: "Chain", bracelets: "Bracelet" };

// One piece of jewellery as a card: photo (click for the viewer), name, the owner's text, and an enquiry link.
export default function ItemCard({ item, categoryName, showCategory = true }) {
  const type = TYPE_BY_SLUG[item.category] || "Other";
  const enquire = `/request?type=${encodeURIComponent(type)}&item=${encodeURIComponent(item.title)}`;

  const badge = (item.isNew || item.festive) && (
    <span className="pointer-events-none absolute left-3 top-3 flex gap-1.5">
      {item.isNew && <span className="rounded-full bg-peacock-500 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ivory-50">New</span>}
      {item.festive && <span className="rounded-full bg-ink-900 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ivory-50">Festive</span>}
    </span>
  );

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-md border border-line bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      {item.images?.length ? (
        <ViewableImage
          images={item.images}
          title={item.title}
          caption={item.description}
          spin={item.spin}
          badge={badge}
          hoverAlt
          imgClassName="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-[1.04]"
        />
      ) : (
        <div className="aspect-[4/3] w-full bg-ivory-200" />
      )}
      <div className="flex flex-1 flex-col p-6">
        {showCategory && categoryName && <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-peacock-600">{categoryName}</span>}
        <h3 className="mt-1.5 text-[21px]">{item.title || "Design name"}</h3>
        {item.description && <p className="mt-2 text-[14.5px] text-ink-muted">{item.description}</p>}
        <div className="mt-auto pt-5">
          <Link href={enquire} className="link-arrow">Enquire</Link>
        </div>
      </div>
    </article>
  );
}
