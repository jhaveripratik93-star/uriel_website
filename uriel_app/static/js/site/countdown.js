/* Uriel Diamonds: [data-countdown]: "Ends in 3 days 4 hrs" on the promotion banner.
 * data-countdown holds the end moment (e.g. 2027-01-01T00:00:00+05:30, set in utils/campaigns.py).
 * Updated every minute. After the end it says the offer has ended; the server hides the banner
 * on the next page load. */
(function () {
  "use strict";

  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  function label(ms) {
    if (ms <= 0) return "This offer has ended";
    const mins = Math.floor(ms / 60000);
    const days = Math.floor(mins / 1440), hrs = Math.floor((mins % 1440) / 60), m = mins % 60;
    if (days >= 1) return `Ends in ${plural(days, "day")}${hrs ? " " + plural(hrs, "hr") : ""}`;
    if (hrs >= 1) return `Last day: ends in ${plural(hrs, "hr")} ${plural(m, "min")}`;
    return `Last day: ends in ${plural(Math.max(1, m), "min")}`;
  }

  function initCountdown(box) {
    const end = Date.parse(box.dataset.countdown);
    const text = box.querySelector("[data-countdown-text]");
    if (!text || Number.isNaN(end)) return;
    const tick = () => {
      const left = end - Date.now();
      text.textContent = label(left);
      box.toggleAttribute("data-urgent", left > 0 && left < 86400000 * 2);
      if (left > 0) setTimeout(tick, Math.min(60000, left));
    };
    tick();
  }

  Uriel.ready(() => document.querySelectorAll("[data-countdown]").forEach(initCountdown));
})();
