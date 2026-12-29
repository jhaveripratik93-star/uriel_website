/* Uriel Diamonds: [data-reveal]: sections fade in as they scroll into view.
 * Uses the helpers in static/js/site/core.js. */
(function () {
  "use strict";
  const { clamp, mod, reducedMotion, pad, el, restartAnimation } = window.Uriel;

  function initReveal(nodes) {
    if (!("IntersectionObserver" in window)) { nodes.forEach((n) => n.classList.add("is-shown")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("is-shown"); io.unobserve(en.target); }
      });
    }, { threshold: 0.1 });
    nodes.forEach((n) => io.observe(n));
  }

  Uriel.ready(() => initReveal(document.querySelectorAll("[data-reveal]")));
})();
