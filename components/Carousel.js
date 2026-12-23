"use client";
import { Children, useCallback, useEffect, useRef, useState } from "react";

// Literal class names so Tailwind can detect them. Gap between items is fixed at 2rem (gap-8).
const BASE = {
  1: "basis-full",
  2: "basis-[calc((100%-2rem)/2)]",
  3: "basis-[calc((100%-4rem)/3)]",
  4: "basis-[calc((100%-6rem)/4)]",
};
const SM = {
  1: "sm:basis-full",
  2: "sm:basis-[calc((100%-2rem)/2)]",
  3: "sm:basis-[calc((100%-4rem)/3)]",
  4: "sm:basis-[calc((100%-6rem)/4)]",
};
const LG = {
  1: "lg:basis-full",
  2: "lg:basis-[calc((100%-2rem)/2)]",
  3: "lg:basis-[calc((100%-4rem)/3)]",
  4: "lg:basis-[calc((100%-6rem)/4)]",
};

/**
 * Swipeable slider with arrows, dots and optional autoplay.
 * perView: how many items are visible at each breakpoint, e.g. { base: 1, sm: 2, lg: 4 }.
 */
export default function Carousel({
  children,
  label,
  perView = { base: 1 },
  autoplay = 0,
  className = "",
  itemClassName = "",
  compact = false,
}) {
  const track = useRef(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [paused, setPaused] = useState(false);
  const items = Children.toArray(children);

  const itemClass = [
    BASE[perView.base ?? 1],
    SM[perView.sm ?? perView.base ?? 1],
    LG[perView.lg ?? perView.sm ?? perView.base ?? 1],
    itemClassName,
  ].join(" ");

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    // Width can be 0 while the layout is resizing or hidden; never compute pages from that.
    if (!el.clientWidth) return;
    const max = el.scrollWidth - el.clientWidth;
    const raw = max <= 2 ? 1 : Math.ceil(el.scrollWidth / el.clientWidth - 0.01);
    const count = Math.min(Math.max(raw, 1), el.children.length || 1);
    setPages(count);
    setPage(count <= 1 ? 0 : Math.round((el.scrollLeft / max) * (count - 1)));
  }, []);

  useEffect(() => {
    measure();
    const el = track.current;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, items.length]);

  const step = () => {
    const el = track.current;
    const [a, b] = el.children;
    return b ? b.offsetLeft - a.offsetLeft : el.clientWidth;
  };

  const next = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 4;
    if (atEnd) el.scrollTo({ left: 0, behavior: "smooth" });
    else el.scrollBy({ left: step(), behavior: "smooth" });
  }, []);

  const prev = () => {
    const el = track.current;
    if (el.scrollLeft <= 4) el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
    else el.scrollBy({ left: -step(), behavior: "smooth" });
  };

  const goTo = (i) => {
    const el = track.current;
    const max = el.scrollWidth - el.clientWidth;
    el.scrollTo({ left: pages <= 1 ? 0 : (max / (pages - 1)) * i, behavior: "smooth" });
  };

  // Gentle autoplay: pauses on hover/focus, when the tab is hidden, and for reduced-motion users.
  useEffect(() => {
    if (!autoplay || pages <= 1 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!document.hidden) next(); }, autoplay);
    return () => clearInterval(t);
  }, [autoplay, pages, paused, next]);

  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); next(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
  };

  const arrow = `absolute top-[38%] z-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-ivory-50/95 text-ink shadow-card backdrop-blur transition hover:border-peacock-500 hover:bg-peacock-500 hover:text-ivory-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-peacock-500 ${
    compact ? "h-8 w-8 text-sm" : "h-11 w-11 text-lg"
  } ${pages > 1 ? "flex" : "hidden"}`;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={`group/car relative ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      // Pause for keyboard users only; a mouse click on an arrow shouldn't leave autoplay stuck.
      onFocus={(e) => e.target.matches(":focus-visible") && setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={onKeyDown}
    >
      <div
        ref={track}
        onScroll={measure}
        tabIndex={0}
        aria-label={`${label} slides`}
        className="no-scrollbar flex snap-x snap-mandatory gap-8 overflow-x-auto scroll-smooth outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
      >
        {items.map((child, i) => (
          <div key={i} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${items.length}`} className={`min-w-0 shrink-0 snap-start ${itemClass}`}>
            {child}
          </div>
        ))}
      </div>

      <button type="button" onClick={prev} aria-label="Previous" className={`${arrow} ${compact ? "left-2" : "-left-2 sm:-left-5"}`}>←</button>
      <button type="button" onClick={next} aria-label="Next" className={`${arrow} ${compact ? "right-2" : "-right-2 sm:-right-5"}`}>→</button>

      {pages > 1 && (
        <div className="mt-10 flex justify-center gap-2" role="group" aria-label={`${label} pages`}>
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Go to page ${i + 1}`}
              aria-current={i === page}
              className={`h-2 rounded-full transition-all duration-300 ${i === page ? "w-8 bg-peacock-500" : "w-2 bg-ink/20 hover:bg-ink/40"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
