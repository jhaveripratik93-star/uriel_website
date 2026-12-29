/* Uriel Diamonds: img.shimmer: a soft gold shimmer shows behind a photo until it has loaded.
 * This file marks loaded photos with .is-loaded (static/src/features/image-loading.css).
 * Works for photos added later too (home showcase, photo thumbnails), because "load" is
 * caught for the whole page. Without JavaScript the shimmer never appears. */
(function () {
  "use strict";

  const done = (img) => img.classList.add("is-loaded");
  // A photo that fails still stops shimmering.
  document.addEventListener("load", (e) => { if (e.target.tagName === "IMG") done(e.target); }, true);
  document.addEventListener("error", (e) => { if (e.target.tagName === "IMG") done(e.target); }, true);

  Uriel.ready(() => document.querySelectorAll("img.shimmer").forEach((img) => { if (img.complete) done(img); }));
})();
