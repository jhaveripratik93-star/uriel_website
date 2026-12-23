import Link from "next/link";
import Logo from "./Logo";

const explore = [
  { href: "/", label: "Home" },
  { href: "/transformations", label: "Transformations" },
  { href: "/collections", label: "Collections" },
  { href: "/arrivals", label: "New & Festive" },
  { href: "/request", label: "Request a design" },
];

const h4 = "mb-4 text-[11px] font-semibold uppercase tracking-[0.28em] text-peacock-400";
const a = "no-underline transition hover:text-peacock-400";

// Footer in engagengrow's layout: brand and short text, then link columns, then a thin copyright bar.
export default function Footer({ shop, categories = [] }) {
  return (
    <footer className="bg-ink-950 text-ivory-200/80">
      <div className="wrap grid gap-12 pb-14 pt-[72px] sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo />
          <p className="mt-4 max-w-[320px] text-sm">
            Bespoke diamond jewellery. Share your idea, and Vinay designs it, refines it with you, and crafts it by hand.
          </p>
          {shop.instagram && (
            <a href={`https://instagram.com/${shop.instagram}`} target="_blank" rel="noreferrer" className={`mt-5 inline-block text-sm ${a}`}>
              Instagram @{shop.instagram}
            </a>
          )}
        </div>
        <div>
          <h4 className={h4}>Explore</h4>
          <ul className="grid gap-2.5 text-sm">
            {explore.map((l) => <li key={l.href}><Link href={l.href} className={a}>{l.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <h4 className={h4}>Collections</h4>
          <ul className="grid gap-2.5 text-sm">
            {categories.map((c) => <li key={c.slug}><Link href={`/collections/${c.slug}`} className={a}>{c.name}</Link></li>)}
          </ul>
        </div>
      </div>
      <div className="border-t border-peacock-400/15 px-6 py-5 text-center text-[11px] uppercase tracking-[0.2em] text-peacock-300/70">
        © {new Date().getFullYear()} Uriel Diamonds by Vinay Jewellers ·{" "}
        <Link href="/admin" className={a}>Owner login</Link>
      </div>
    </footer>
  );
}
