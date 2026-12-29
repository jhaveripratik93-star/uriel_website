/* Uriel Diamonds: [data-carousel]: swipeable sliders with arrows, dots and optional autoplay.
 * Uses the helpers in static/js/site/core.js. */
(function () {
  "use strict";
  const { clamp, mod, reducedMotion, pad, el, restartAnimation } = window.Uriel;

  function initCarousel(root) {
    const track = root.querySelector("[data-track]");
    const prevBtn = root.querySelector("[data-prev]");
    const nextBtn = root.querySelector("[data-next]");
    const dots = root.querySelector("[data-dots]");
    const autoplay = parseInt(root.dataset.autoplay || "0", 10);
    const label = root.getAttribute("aria-label") || "Slides";
    let pages = 1, page = 0, paused = false, timer = null;

    function step() {
      const [a, b] = track.children;
      return b ? b.offsetLeft - a.offsetLeft : track.clientWidth;
    }
    function measure() {
      // Width can be 0 while the layout is resizing or hidden; never compute pages from that.
      if (!track.clientWidth) return;
      const max = track.scrollWidth - track.clientWidth;
      const raw = max <= 2 ? 1 : Math.ceil(track.scrollWidth / track.clientWidth - 0.01);
      const count = Math.min(Math.max(raw, 1), track.children.length || 1);
      if (count !== pages || !dots.children.length) buildDots(count);
      pages = count;
      page = count <= 1 ? 0 : Math.round((track.scrollLeft / max) * (count - 1));
      [prevBtn, nextBtn].forEach((b) => b.toggleAttribute("data-on", pages > 1));
      dots.toggleAttribute("data-on", pages > 1);
      [...dots.children].forEach((d, k) => {
        const on = k === page;
        d.setAttribute("aria-current", on ? "true" : "false");
        d.className = "h-2 rounded-full transition-all duration-300 " + (on ? "w-8 bg-gold-500" : "w-2 bg-ink/20 hover:bg-ink/40");
      });
      restart();
    }
    function buildDots(count) {
      dots.replaceChildren();
      for (let k = 0; k < count; k++) {
        const d = el("button", "", { type: "button", "aria-label": `Go to page ${k + 1}` });
        d.addEventListener("click", () => goTo(k));
        dots.append(d);
      }
    }
    function next() {
      const atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 4;
      if (atEnd) track.scrollTo({ left: 0, behavior: "smooth" });
      else track.scrollBy({ left: step(), behavior: "smooth" });
    }
    function prev() {
      if (track.scrollLeft <= 4) track.scrollTo({ left: track.scrollWidth, behavior: "smooth" });
      else track.scrollBy({ left: -step(), behavior: "smooth" });
    }
    function goTo(k) {
      const max = track.scrollWidth - track.clientWidth;
      track.scrollTo({ left: pages <= 1 ? 0 : (max / (pages - 1)) * k, behavior: "smooth" });
    }
    // Gentle autoplay: pauses on hover/keyboard focus, when the tab is hidden, and for reduced motion.
    function restart() {
      clearInterval(timer);
      if (!autoplay || pages <= 1 || paused || reducedMotion()) return;
      timer = setInterval(() => { if (!document.hidden) next(); }, autoplay);
    }

    prevBtn.addEventListener("click", prev);
    nextBtn.addEventListener("click", next);
    track.addEventListener("scroll", measure, { passive: true });
    root.addEventListener("mouseenter", () => { paused = true; restart(); });
    root.addEventListener("mouseleave", () => { paused = false; restart(); });
    // Pause for keyboard users only; a mouse click on an arrow shouldn't leave autoplay stuck.
    root.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) { paused = true; restart(); } });
    root.addEventListener("focusout", () => { paused = false; restart(); });
    root.addEventListener("keydown", (e) => {
      if (e.target.closest("[role=dialog]")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    });
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(track);
    else window.addEventListener("resize", measure);
    track.setAttribute("aria-label", `${label} slides`);
    measure();
  }

  Uriel.ready(() => document.querySelectorAll("[data-carousel]").forEach(initCarousel));
})();
