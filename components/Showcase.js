"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ViewableImage } from "./Viewer";

const TYPE_BY_SLUG = { rings: "Ring", earrings: "Earrings", chains: "Chain", bracelets: "Bracelet" };
const pad = (n) => String(n).padStart(2, "0");

/**
 * "New designs" showcase for the dark hero: one large framed photo at a time (click opens the viewer),
 * a floating label card, a thin progress line, and a row of the next pieces.
 * items: [{ id, title, description, images, spin, category, categoryName }]
 */
export default function Showcase({ items, interval = 6000 }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const n = items.length;
  const go = useCallback((d) => setI((x) => (x + d + n) % n), [n]);

  useEffect(() => setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  useEffect(() => {
    if (n < 2 || paused || reduced) return;
    const t = setTimeout(() => { if (!document.hidden) go(1); }, interval);
    return () => clearTimeout(t);
  }, [i, n, paused, reduced, go, interval]);

  if (!n) return null;
  const it = items[i];
  const next = Array.from({ length: Math.min(4, n - 1) }, (_, k) => ({ item: items[(i + k + 1) % n], at: (i + k + 1) % n }));
  const enquire = `/request?type=${encodeURIComponent(TYPE_BY_SLUG[it.category] || "Other")}&item=${encodeURIComponent(it.title)}`;
  const arrow = "flex h-10 w-10 items-center justify-center rounded-full border border-ivory-200/35 text-ivory-100 transition hover:border-peacock-400 hover:bg-peacock-400 hover:text-ink-950";

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="New designs"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      {/* Framed photo with a soft peacock glow */}
      <div className="relative overflow-hidden rounded-[28px] border border-peacock-400/50 bg-ink-950 p-3 shadow-glow">
        <div key={it.id} className="relative animate-fade-in overflow-hidden rounded-[18px]">
          <ViewableImage
            images={it.images}
            title={it.title}
            caption={it.description}
            spin={it.spin}
            imgClassName="aspect-[4/3] w-full object-cover transition duration-700 group-hover/view:scale-[1.03]"
          />
          {n > 1 && (
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-white/25">
              <span
                key={`${it.id}-${paused}`}
                className="block h-full origin-left bg-peacock-400"
                style={reduced || paused ? { transform: "scaleX(0)" } : { animation: `progress ${interval}ms linear both` }}
              />
            </span>
          )}
        </div>

        {/* Floating label card, like engagengrow's .float */}
        <div className="float-card pointer-events-none absolute left-7 top-7 hidden w-[210px] sm:block" aria-hidden="true">
          <small>Tap the photo</small>
          <strong className="mt-1.5 block font-serif text-[19px] font-medium leading-tight">See it up close</strong>
          <span className="mt-0.5 block text-[13px] opacity-80">Zoom, tilt and rotate</span>
        </div>
      </div>

      <div className="mt-6 flex items-start justify-between gap-5">
        <div className="min-w-0" aria-live="polite">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-peacock-400">
            {it.categoryName || "New design"} · {pad(i + 1)} / {pad(n)}
          </p>
          <h3 className="mt-1.5 text-[26px] text-ivory-50">{it.title}</h3>
          {it.description && <p className="mt-1.5 line-clamp-2 max-w-md text-[14.5px] text-ivory-200/75">{it.description}</p>}
          <Link href={enquire} className="link-arrow mt-3">Enquire about this piece</Link>
        </div>
        {n > 1 && (
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={() => go(-1)} aria-label="Previous design" className={arrow}>←</button>
            <button type="button" onClick={() => go(1)} aria-label="Next design" className={arrow}>→</button>
          </div>
        )}
      </div>

      {next.length > 0 && (
        <div className="mt-6 grid grid-cols-4 gap-3" role="group" aria-label="Up next">
          {next.map(({ item, at }) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setI(at)}
              aria-label={`Show ${item.title}`}
              className="group/th overflow-hidden rounded-md border border-ivory-200/15 transition hover:border-peacock-400"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.images[0]} alt="" loading="lazy" className="aspect-square w-full object-cover opacity-75 transition duration-500 group-hover/th:scale-105 group-hover/th:opacity-100" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
