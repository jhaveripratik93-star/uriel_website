/* Uriel Diamonds: small helpers shared by the public-page scripts (static/js/site/*.js).
 * Loaded first (see SITE_SCRIPTS in utils/assets.py). */
(function () {
  "use strict";

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mod = (n, m) => ((n % m) + m) % m;
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pad = (n) => String(n).padStart(2, "0");

  function el(tag, cls, attrs) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v === false || v == null) continue;
      if (k === "text") node.textContent = v;
      else node.setAttribute(k, v === true ? "" : v);
    }
    return node;
  }

  function restartAnimation(node, cls) {
    node.classList.remove(cls);
    void node.offsetWidth; // force a reflow so the animation plays again
    node.classList.add(cls);
  }

  // Runs fn once the page is ready (each feature file uses this to start).
  const ready = (fn) => (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fn) : fn());

  window.Uriel = { clamp, mod, reducedMotion, pad, el, restartAnimation, ready };
})();
