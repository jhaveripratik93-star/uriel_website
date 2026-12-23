import Link from "next/link";
import Logo from "./Logo";

const links = [
  { href: "/transformations", label: "Transformations" },
  { href: "/collections", label: "Collections" },
  { href: "/arrivals", label: "New & Festive" },
  { href: "#about", label: "About" },
  { href: "#shop", label: "Contact" },
];

// Dark sticky nav, as on engagengrow.com: logo left, links centre, one outlined action right.
export default function Header() {
  return (
    <header className="sticky top-0 z-[100] bg-ink-900/[.96] text-ivory-200 backdrop-blur-md">
      <div className="wrap flex h-[68px] items-center justify-between gap-4">
        <Logo />

        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex items-center gap-6 whitespace-nowrap text-xs font-medium uppercase tracking-[0.16em]">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="no-underline opacity-85 transition hover:text-peacock-400 hover:opacity-100">{l.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/request" className="btn-line hidden sm:inline-flex !px-[18px] !py-[11px] !text-[11px] whitespace-nowrap text-peacock-400">
            Request a design
          </Link>

          {/* Mobile menu, no JavaScript needed. The header is the positioning parent. */}
          <details className="group xl:hidden">
            <summary
              aria-label="Menu"
              className="flex h-[42px] w-[42px] cursor-pointer list-none items-center justify-center rounded border border-ivory-200/35 text-lg text-ivory-100 [&::-webkit-details-marker]:hidden"
            >
              <span className="group-open:hidden" aria-hidden="true">☰</span>
              <span className="hidden group-open:inline" aria-hidden="true">✕</span>
            </summary>
            <nav aria-label="Mobile" className="absolute inset-x-0 top-[68px] border-t border-peacock-400/20 bg-ink-900 shadow-deep">
              <ul className="text-xs font-medium uppercase tracking-[0.18em]">
                <li><Link href="/" className="block border-b border-white/[.06] px-6 py-4 no-underline hover:text-peacock-400">Home</Link></li>
                {links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} className="block border-b border-white/[.06] px-6 py-4 no-underline hover:text-peacock-400">{l.label}</a>
                  </li>
                ))}
                <li className="sm:hidden"><Link href="/request" className="block px-6 py-4 text-peacock-400 no-underline">Request a design</Link></li>
              </ul>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
