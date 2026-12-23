"use client";
import { useEffect, useRef } from "react";

// A box whose content scrolls slowly by itself. It pauses while the visitor hovers or focuses it,
// and visitors can always scroll it by hand. Users who prefer reduced motion get a normal scroll box.
export default function AutoScroll({ children, label, className = "" }) {
  const ref = useRef(null);
  const paused = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf;
    let pos = el.scrollTop;
    let last = performance.now();
    let waited = 0;

    const tick = (now) => {
      const dt = now - last;
      last = now;
      const max = el.scrollHeight - el.clientHeight;
      if (paused.current || max <= 2) {
        pos = el.scrollTop;
        waited = 0;
      } else if (pos >= max - 1) {
        waited += dt; // rest at the bottom, then start over
        if (waited > 1800) {
          pos = 0;
          waited = 0;
          el.scrollTop = 0;
        }
      } else {
        pos = Math.min(max, pos + dt * 0.022);
        el.scrollTop = pos;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const pause = () => (paused.current = true);
  const resume = () => (paused.current = false);

  return (
    <div
      ref={ref}
      tabIndex={0}
      role="region"
      aria-label={label}
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={resume}
      onTouchStart={pause}
      onTouchEnd={resume}
      className={`no-scrollbar overflow-y-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-forest-700 ${className}`}
    >
      {children}
    </div>
  );
}
