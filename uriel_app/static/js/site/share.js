/* Uriel Diamonds: [data-share]: the "Share this piece" button on piece pages.
 * Phones: opens the phone's own share menu (WhatsApp, Instagram, ...). Computers without one:
 * copies the link and says "Link copied". */
(function () {
  "use strict";

  function initShare(btn) {
    const label = btn.querySelector("[data-share-label]");
    const original = label ? label.textContent : "";
    const say = (text) => {
      if (!label) return;
      label.textContent = text;
      setTimeout(() => (label.textContent = original), 2500);
    };
    btn.addEventListener("click", async () => {
      const data = { title: btn.dataset.shareTitle, text: btn.dataset.shareText, url: btn.dataset.shareUrl };
      if (navigator.share) {
        try { await navigator.share(data); } catch (e) { /* closed the share menu */ }
        return;
      }
      try {
        await navigator.clipboard.writeText(data.url);
        say("Link copied");
      } catch (e) {
        window.prompt("Copy this link:", data.url);
      }
    });
  }

  Uriel.ready(() => document.querySelectorAll("[data-share]").forEach(initShare));
})();
