/* Uriel Diamonds: [data-switcher]: small photos under a photo that change it (transformation steps, piece pages).
 * Uses the helpers in static/js/site/core.js. */
(function () {
  "use strict";
  const { clamp, mod, reducedMotion, pad, el, restartAnimation } = window.Uriel;

  function initSwitcher(box) {
    const viewer = box.querySelector("[data-viewer]");
    const main = viewer && viewer.querySelector("[data-viewer-img]");
    if (!main) return;
    const images = JSON.parse(viewer.dataset.images || "[]");
    const buttons = box.querySelectorAll("[data-switch-to]");
    buttons.forEach((b) => b.addEventListener("click", () => {
      const n = parseInt(b.dataset.switchTo, 10);
      viewer.dataset.index = String(n);
      // Smaller copies first (data-srcset from the server), so the browser does not fetch the full photo.
      if (b.dataset.srcset) main.srcset = b.dataset.srcset;
      else main.removeAttribute("srcset");
      main.src = images[n];
      restartAnimation(main, "animate-fade-in");
      buttons.forEach((x) => x.setAttribute("aria-current", x === b ? "true" : "false"));
    }));
  }

  Uriel.ready(() => document.querySelectorAll("[data-switcher]").forEach(initSwitcher));
})();
