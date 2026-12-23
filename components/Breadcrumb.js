import Link from "next/link";

// items: [{ label, href? }]. The last item is the current page.
// dark: for use on top of a dark hero.
export default function Breadcrumb({ items, dark = false }) {
  return (
    <nav aria-label="Breadcrumb" className={dark ? "border-y border-white/[.06] bg-ink-900" : "border-b border-line bg-ivory-50"}>
      <ol className={`wrap flex flex-wrap items-center gap-x-2.5 gap-y-1 py-3.5 text-[11px] font-medium uppercase tracking-[0.18em] ${dark ? "text-ivory-200/60" : "text-ink-muted"}`}>
        {items.map((it, i) => {
          const last = i === items.length - 1;
          return (
            <li key={it.label} className="flex items-center gap-2.5">
              {last ? (
                <span aria-current="page" className={dark ? "text-ivory-50" : "text-ink"}>{it.label}</span>
              ) : (
                <>
                  <Link href={it.href} className={`no-underline transition ${dark ? "hover:text-peacock-400" : "hover:text-peacock-600"}`}>{it.label}</Link>
                  <span aria-hidden="true" className={dark ? "text-peacock-400" : "text-peacock-600"}>/</span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
