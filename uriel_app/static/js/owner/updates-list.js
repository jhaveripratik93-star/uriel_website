/* Uriel owner pages: dashboard → Updates list. The interest buttons (Everyone, Weddings, Diwali, ...)
 * show only the people in that group, and make "Download" give that group only
 * (/api/admin/subscribers.csv?interest=Weddings). */
(function () {
  "use strict";
  const box = document.querySelector("[data-updates-list]");
  if (!box) return;
  const buttons = [...box.querySelectorAll("[data-interest-filter]")];
  const rows = [...box.querySelectorAll("[data-subscriber]")];
  const none = box.querySelector("[data-updates-none]");
  const download = box.querySelector("[data-updates-download]");
  const downloadLabel = box.querySelector("[data-updates-download-label]");

  buttons.forEach((btn) => btn.addEventListener("click", () => {
    const want = btn.dataset.interestFilter;
    buttons.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
    let shown = 0;
    rows.forEach((row) => {
      let list = [];
      try { list = JSON.parse(row.dataset.interests || "[]"); } catch (e) { list = []; }
      row.hidden = !!want && !list.includes(want);
      if (!row.hidden) shown++;
    });
    if (none) none.hidden = shown > 0;
    if (download) download.href = "/api/admin/subscribers.csv" + (want ? "?interest=" + encodeURIComponent(want) : "");
    if (downloadLabel) downloadLabel.textContent = want ? `“${want}” list` : "list";
  }));
})();
