/* Uriel Diamonds: [data-showcase]: the home page "Newly designed" card, photo strip, arrows and autoplay.
 * Uses the helpers in static/js/site/core.js. */
(function () {
  "use strict";
  const { clamp, mod, reducedMotion, pad, el, restartAnimation } = window.Uriel;

  function viewerButton(it, imgClass) {
    const b = el("button", "group/view relative block w-full cursor-zoom-in overflow-hidden", {
      type: "button", "data-viewer": true, "data-images": JSON.stringify(it.images), "data-index": "0",
      "data-title": it.title, "data-caption": it.description, "data-spin": it.spin ? "true" : "false",
      "aria-haspopup": "dialog", "aria-label": `View ${it.title || "photo"} larger`,
    });
    // srcset (smaller copies) comes from the server; set before src so only one file is fetched.
    b.append(el("img", "shimmer " + imgClass, {
      srcset: it.srcset || null, sizes: it.srcset ? "(min-width: 768px) 360px, 100vw" : null,
      src: it.images[0], alt: it.title, decoding: "async", "data-viewer-img": true,
    }));
    b.append(el("span", "pointer-events-none absolute bottom-4 right-4 flex h-9 w-9 items-center justify-center bg-ivory-50/90 text-sm text-ink opacity-0 backdrop-blur transition duration-300 group-hover/view:opacity-100 group-focus-visible/view:opacity-100", { "aria-hidden": "true", text: "⤢" }));
    if (it.spin && it.images.length > 2) {
      b.append(el("span", "pointer-events-none absolute bottom-4 left-4 bg-ivory-50/90 px-2.5 py-1 text-[10px] tracking-[0.2em] text-ink backdrop-blur", { "aria-hidden": "true", text: "360°" }));
    }
    return b;
  }

  function initShowcase(root) {
    let items;
    try { items = JSON.parse(root.dataset.items || "[]"); } catch (e) { return; }
    const n = items.length;
    if (n < 1) return;
    const interval = parseInt(root.dataset.interval || "6000", 10);
    const reduced = reducedMotion();
    const q = (sel) => root.querySelector(sel);
    const frame = q("[data-sc-frame]"), photo = q("[data-sc-photo]"), progress = q("[data-sc-progress]");
    const thumbs = q("[data-sc-thumbs]");
    const imgClass = "aspect-[4/3] w-full object-cover transition duration-700 group-hover/view:scale-[1.03]";
    let i = 0, paused = false, timer = null;

    function show(k) {
      i = mod(k, n);
      const it = items[i];
      photo.replaceChildren(viewerButton(it, imgClass));
      restartAnimation(frame, "animate-fade-in");
      q("[data-sc-cat]").textContent = it.categoryName || "New design";
      const count = q("[data-sc-count]");
      if (count) count.textContent = `${pad(i + 1)} / ${pad(n)}`;
      q("[data-sc-title]").textContent = it.title;
      const desc = q("[data-sc-desc]");
      desc.textContent = it.description || "";
      desc.hidden = !it.description;
      q("[data-sc-link]").href = it.enquire;
      const view = q("[data-sc-view]");
      if (view && it.url) view.href = it.url;
      if (thumbs) {
        // Highlight the current piece in the strip and keep it in view (without scrolling the page).
        [...thumbs.children].forEach((b, k) => b.setAttribute("aria-current", k === i ? "true" : "false"));
        const cur = thumbs.children[i];
        if (cur) {
          const left = cur.offsetLeft - (thumbs.clientWidth - cur.offsetWidth) / 2;
          thumbs.scrollTo({ left: Math.max(0, left), behavior: reduced ? "auto" : "smooth" });
        }
      }
      schedule();
    }

    function schedule() {
      clearTimeout(timer);
      if (progress) {
        progress.style.animation = "none";
        progress.style.transform = "scaleX(0)";
      }
      if (n < 2 || paused || reduced) return;
      if (progress) {
        void progress.offsetWidth;
        progress.style.transform = "";
        progress.style.animation = `progress ${interval}ms linear both`;
      }
      timer = setTimeout(() => (document.hidden ? schedule() : show(i + 1)), interval);
    }

    const prev = q("[data-sc-prev]"), next = q("[data-sc-next]");
    if (prev) prev.addEventListener("click", () => show(i - 1));
    if (next) next.addEventListener("click", () => show(i + 1));
    if (thumbs) thumbs.addEventListener("click", (e) => {
      const b = e.target.closest("[data-at]");
      if (b) show(parseInt(b.dataset.at, 10));
    });
    const pause = (on) => { paused = on; schedule(); };
    root.addEventListener("mouseenter", () => pause(true));
    root.addEventListener("mouseleave", () => pause(false));
    root.addEventListener("focusin", () => pause(true));
    root.addEventListener("focusout", (e) => { if (!root.contains(e.relatedTarget)) pause(false); });
    root.addEventListener("keydown", (e) => {
      if (e.target.closest("[role=dialog]")) return;
      if (e.key === "ArrowRight") show(i + 1);
      if (e.key === "ArrowLeft") show(i - 1);
    });
    schedule();
  }

  Uriel.ready(() => document.querySelectorAll("[data-showcase]").forEach(initShowcase));
})();
