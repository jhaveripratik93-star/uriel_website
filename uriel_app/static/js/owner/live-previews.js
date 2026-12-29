/* Uriel owner pages: live previews in the dashboard (a new piece's card, the promotion banner).
 * Uses static/js/owner/core.js. */
(function () {
  "use strict";
  const { NOTICE_KEY, csrfToken, call, json, setBusy, swReady } = window.UrielOwner;
  const dash = document.querySelector("[data-dashboard]");
  if (!dash) return;

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  const imageFiles = (input) => [...(input.files || [])].filter((f) => f.type.startsWith("image/"));
  const objectUrls = new Set();
  function previewUrl(file) {
    const url = URL.createObjectURL(file);
    objectUrls.add(url);
    return url;
  }

  // New piece: the card as it will appear on the website.
  const itemForm = dash.querySelector("[data-item-preview]");
  if (itemForm) {
    const box = itemForm.querySelector("[data-preview-card]");
    const empty = itemForm.querySelector("[data-preview-empty]");
    const fileInput = itemForm.querySelector("input[name=images]");
    let photo = "";
    const draw = () => {
      const f = itemForm.elements;
      const cat = f.category.options[f.category.selectedIndex];
      const card = el("article", "group flex h-full flex-col overflow-hidden rounded-md border border-line bg-white shadow-card");
      const media = el("div", "relative");
      if (photo) {
        const img = el("img", "aspect-[4/3] w-full object-cover");
        img.src = photo;
        img.alt = "";
        media.append(img);
      } else media.append(el("div", "aspect-[4/3] w-full bg-ivory-200"));
      if (f.isNew.checked || f.festive.checked) {
        const badges = el("span", "pointer-events-none absolute left-3 top-3 flex gap-1.5");
        if (f.isNew.checked) badges.append(el("span", "rounded-full bg-gold-400 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-950", "New"));
        if (f.festive.checked) badges.append(el("span", "rounded-full bg-ink-900 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ivory-50", "Festive"));
        media.append(badges);
      }
      const body = el("div", "flex flex-1 flex-col p-6");
      if (cat) body.append(el("span", "text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-700", cat.textContent));
      body.append(el("h3", "mt-1.5 text-[21px]", f.title.value || "Design name"));
      if (f.description.value) body.append(el("p", "mt-2 text-[14.5px] text-ink-muted", f.description.value));
      const foot = el("div", "mt-auto flex flex-col items-start gap-2.5 pt-5");
      foot.append(el("span", "link-arrow", "View details"),
        el("span", "text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted underline underline-offset-4", "Enquire about this piece"));
      body.append(foot);
      card.append(media, body);
      box.replaceChildren(card);
      empty.hidden = !!photo;
    };
    fileInput.addEventListener("change", () => {
      const files = imageFiles(fileInput);
      photo = files.length ? previewUrl(files[0]) : "";
      draw();
    });
    itemForm.addEventListener("input", draw);
    itemForm.addEventListener("change", draw);
    draw();
  }

  // Promotion: the banner as it will appear on the home page.
  const promoForm = dash.querySelector("[data-promo-form]");
  if (promoForm) {
    const box = dash.querySelector("[data-promo-preview]");
    const savedImage = promoForm.dataset.savedImage || "";
    let chosen = "";
    const draw = () => {
      const f = promoForm.elements;
      const removing = f.removeImage && f.removeImage.checked;
      const image = chosen || (removing ? "" : savedImage);
      const headline = f.headline.value.trim();
      if (!headline) {
        box.replaceChildren(el("p", "p-6 text-sm text-forest-800", "Type a headline to see the banner."));
        return;
      }
      // Same classes as templates/components/promotion_banner.html (sizes in static/src/pages/home.css).
      const section = el("section", "promo-section");
      const grid = el("div", "wrap promo-grid " + (image ? "promo-grid-photo" : "text-center"));
      const text = el("div");
      if (f.eyebrow.value.trim()) text.append(el("span", "eyebrow", f.eyebrow.value.trim()));
      text.append(el("h2", "promo-title " + (image ? "" : "mx-auto max-w-[760px]"), headline));
      if (f.text.value.trim()) text.append(el("p", "promo-text " + (image ? "" : "mx-auto"), f.text.value.trim()));
      const actions = el("div", "promo-actions " + (image ? "" : "justify-center"));
      if (f.endsAt && f.endsAt.value) {
        // Same wording as the site's countdown (static/js/site/countdown.js), counted to the end of that day in India.
        const left = Date.parse(f.endsAt.value + "T00:00:00+05:30") + 86400000 - Date.now();
        const days = Math.floor(left / 86400000);
        const chip = el("p", "promo-countdown");
        chip.append(el("span", "h-1.5 w-1.5 shrink-0 rounded-full bg-gold-600"),
          el("span", "", left <= 0 ? "This offer has ended" : days >= 1 ? `Ends in ${days} day${days === 1 ? "" : "s"}` : "Last day"));
        actions.append(chip);
      }
      if (f.ctaLabel.value.trim() && f.ctaLink.value.trim()) actions.append(el("span", "btn-ink", f.ctaLabel.value.trim()));
      if (actions.childElementCount) text.append(actions);
      grid.append(text);
      if (image) {
        const pic = el("div", "promo-photo-box");
        const img = el("img", "shot promo-photo");
        img.src = image;
        img.alt = headline;
        pic.append(img);
        grid.append(pic);
      }
      section.append(grid);
      box.replaceChildren(section);
    };
    const fileInput = promoForm.querySelector("input[name=image]");
    fileInput.addEventListener("change", () => {
      const files = imageFiles(fileInput);
      chosen = files.length ? previewUrl(files[0]) : "";
      draw();
    });
    promoForm.addEventListener("input", draw);
    promoForm.addEventListener("change", draw);
    draw();
  }

  window.addEventListener("pagehide", () => objectUrls.forEach((u) => URL.revokeObjectURL(u)));
})();
