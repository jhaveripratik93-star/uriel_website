/* Uriel Diamonds: [data-autoscroll]: the home page "Latest from the atelier" box that scrolls by itself.
 * Uses the helpers in static/js/site/core.js. */
(function () {
  "use strict";
  const { clamp, mod, reducedMotion, pad, el, restartAnimation } = window.Uriel;

  function initAutoScroll(box) {
    if (reducedMotion()) return;
    let paused = false, pos = box.scrollTop, last = performance.now(), waited = 0;
    const pause = () => (paused = true), resume = () => (paused = false);
    ["mouseenter", "focus", "touchstart"].forEach((ev) => box.addEventListener(ev, pause, { passive: true }));
    ["mouseleave", "blur", "touchend"].forEach((ev) => box.addEventListener(ev, resume, { passive: true }));
    function tick(now) {
      const dt = now - last;
      last = now;
      const max = box.scrollHeight - box.clientHeight;
      if (paused || max <= 2) { pos = box.scrollTop; waited = 0; }
      else if (pos >= max - 1) {
        waited += dt; // rest at the bottom, then start over
        if (waited > 1800) { pos = 0; waited = 0; box.scrollTop = 0; }
      } else {
        pos = Math.min(max, pos + dt * 0.022);
        box.scrollTop = pos;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  Uriel.ready(() => document.querySelectorAll("[data-autoscroll]").forEach(initAutoScroll));
})();
