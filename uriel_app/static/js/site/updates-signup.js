/* Uriel Diamonds: [data-updates]: the "Get updates" sign-up card (pops up once, or from the menu item).
 * Uses the helpers in static/js/site/core.js. */
(function () {
  "use strict";
  const { clamp, mod, reducedMotion, pad, el, restartAnimation } = window.Uriel;

  // Appears after 8 seconds, or once the visitor scrolls a third of the page, whichever is first.
  // Closing it hides it for 14 days; signing up hides it for good. Saved in this browser only.
  // "Get updates" in the menu ([data-open-updates]) opens it at any time, even after that.

  const UPDATES_KEY = "uriel-updates";
  function initUpdates(card) {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(UPDATES_KEY) || "{}"); } catch (e) { saved = {}; }
    const remember = (v) => { try { localStorage.setItem(UPDATES_KEY, JSON.stringify(v)); } catch (e) { /* private mode */ } };
    const formBox = card.querySelector("[data-updates-form-box]");
    const thanks = card.querySelector("[data-updates-thanks]");

    let shown = false, timer = null;
    const open = (fromMenu) => {
      if (!fromMenu && (shown || document.querySelector("[role=dialog]"))) return; // never on top of the photo viewer
      shown = true;
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      formBox.hidden = false;
      thanks.hidden = true;
      card.hidden = false;
      document.documentElement.setAttribute("data-updates-open", ""); // hides the WhatsApp button meanwhile
      requestAnimationFrame(() => requestAnimationFrame(() => {
        card.setAttribute("data-open", "");
        if (fromMenu) card.querySelector("#upd-name").focus({ preventScroll: true });
      }));
    };
    document.querySelectorAll("[data-open-updates]").forEach((b) => b.addEventListener("click", () => {
      const menu = b.closest("details");
      if (menu) menu.open = false;
      open(true);
    }));
    const close = (days) => {
      card.removeAttribute("data-open");
      document.documentElement.removeAttribute("data-updates-open");
      setTimeout(() => (card.hidden = true), 400);
      if (days) remember({ closedUntil: Date.now() + days * 86400000 });
    };
    const onScroll = () => { if (scrollY > (document.documentElement.scrollHeight - innerHeight) / 3) open(); };
    // Pop up by itself only once: not after closing (for 14 days) or signing up, and not on the request form.
    const auto = card.dataset.auto !== "false" && !saved.joined && !(saved.closedUntil && Date.now() < saved.closedUntil);
    if (auto) {
      timer = setTimeout(() => open(), 8000);
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    card.querySelector("[data-updates-close]").addEventListener("click", () => close(14));
    card.addEventListener("keydown", (e) => { if (e.key === "Escape") close(14); });

    const form = card.querySelector("[data-updates-form]");
    const error = card.querySelector("[data-updates-error]");
    const button = form.querySelector("[type=submit]");
    const label = button.textContent;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      error.hidden = true;
      const name = form.name.value.trim(), digits = form.phone.value.replace(/\D/g, "");
      if (!name) { error.textContent = "Please enter your name."; error.hidden = false; return form.name.focus(); }
      if (digits.length < 10) { error.textContent = "Please enter a valid mobile number."; error.hidden = false; return form.phone.focus(); }
      button.disabled = true;
      button.textContent = button.dataset.busyText || "Saving…";
      try {
        const body = new FormData(form);
        body.set("page", location.pathname);
        const res = await fetch(form.action, { method: "POST", body, headers: { Accept: "application/json" } });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not save. Please try again.");
        remember({ joined: true });
        formBox.hidden = true;
        thanks.hidden = false;
        setTimeout(() => close(0), 4000);
      } catch (err) {
        error.textContent = err.message;
        error.hidden = false;
      } finally {
        button.disabled = false;
        button.textContent = label;
      }
    });
  }

  Uriel.ready(() => document.querySelectorAll("[data-updates]").forEach(initUpdates));
})();
