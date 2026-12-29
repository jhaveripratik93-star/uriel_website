/* Uriel Diamonds: [data-request-form]: the "Request a design" form.
 * - Shows small previews of the chosen reference photos, each with a remove button, and checks
 *   the limits (5 photos, 8 MB each) before anything is sent.
 * - Sends the form and shows "Thank you".
 * - "Send this request on WhatsApp" ([data-request-whatsapp]) opens WhatsApp with the form's
 *   details already written.
 * Uses the helpers in static/js/site/core.js. */
(function () {
  "use strict";
  const { reducedMotion, el } = window.Uriel;

  const MAX_PHOTOS = 5;
  const MAX_BYTES = 8 * 1024 * 1024;
  const TYPES = ["image/jpeg", "image/png", "image/webp"];

  function initPhotos(form, showError) {
    const input = form.querySelector("[data-ref-input]");
    const list = form.querySelector("[data-ref-previews]");
    if (!input || !list) return;
    // Changing input.files needs DataTransfer (all current browsers). Without it, only the checks run.
    const canEdit = typeof DataTransfer === "function";
    let chosen = [];
    const urls = new Map();

    function sync() {
      if (!canEdit) return;
      const dt = new DataTransfer();
      chosen.forEach((f) => dt.items.add(f));
      input.files = dt.files;
    }

    function draw() {
      urls.forEach((u, f) => { if (!chosen.includes(f)) { URL.revokeObjectURL(u); urls.delete(f); } });
      list.replaceChildren(...chosen.map((f, i) => {
        if (!urls.has(f)) urls.set(f, URL.createObjectURL(f));
        const li = el("li", "relative overflow-hidden rounded-md border border-line bg-ivory-50");
        li.append(el("img", "aspect-square w-full object-cover", { src: urls.get(f), alt: f.name }));
        if (canEdit) {
          const remove = el("button", "absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-ink-900/80 text-[13px] text-white transition hover:bg-ink-900",
            { type: "button", "aria-label": `Remove ${f.name}`, text: "✕" });
          remove.addEventListener("click", () => { chosen.splice(i, 1); sync(); draw(); input.focus(); });
          li.append(remove);
        }
        return li;
      }));
      list.hidden = chosen.length === 0;
    }

    input.addEventListener("change", () => {
      const picked = [...(input.files || [])];
      const problems = [];
      // Photos picked now are added to the ones chosen before (when the browser allows it).
      const next = canEdit ? chosen.slice() : [];
      for (const f of picked) {
        if (!TYPES.includes(f.type)) { problems.push(`"${f.name}" is not a JPG, PNG or WebP photo.`); continue; }
        if (f.size > MAX_BYTES) { problems.push(`"${f.name}" is larger than 8 MB.`); continue; }
        if (next.some((x) => x.name === f.name && x.size === f.size)) continue;
        if (next.length >= MAX_PHOTOS) { problems.push(`Up to ${MAX_PHOTOS} photos can be sent; the rest were left out.`); break; }
        next.push(f);
      }
      chosen = next;
      if (canEdit) sync();
      else if (problems.length) input.value = ""; // cannot drop single files: ask to choose again
      draw();
      showError(problems.join(" "));
    });
    form.addEventListener("reset", () => { chosen = []; draw(); });
  }

  function initWhatsApp(form) {
    const link = document.querySelector("[data-request-whatsapp]");
    if (!link) return;
    const value = (name) => (form.elements[name] && form.elements[name].value.trim()) || "";
    link.addEventListener("click", () => {
      const lines = [`Hello Uriel Diamonds, I would like a custom ${value("type") ? value("type").toLowerCase() : "design"}.`];
      if (value("name")) lines.push(`Name: ${value("name")}`);
      if (value("budget")) lines.push(`Budget: ${value("budget")}`);
      if (value("metal")) lines.push(`Metal / stone: ${value("metal")}`);
      if (value("details")) lines.push("", value("details"));
      if (form.querySelector("[data-ref-input]")?.files?.length) lines.push("", "I will send my reference photos in this chat.");
      link.href = `${link.dataset.number}?text=${encodeURIComponent(lines.join("\n"))}`;
    });
  }

  function initRequestForm(form) {
    const error = form.querySelector("[data-error]");
    const button = form.querySelector("[type=submit]");
    const label = button.textContent;
    const showError = (msg) => { error.textContent = msg; error.hidden = !msg; };
    initPhotos(form, showError);
    initWhatsApp(form);

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      showError("");
      button.disabled = true;
      button.textContent = button.dataset.busyText || "Sending…";
      try {
        const res = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not send your request.");
        document.querySelector("[data-request-body]").hidden = true;
        const done = document.querySelector("[data-request-done]");
        done.hidden = false;
        done.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" });
      } catch (err) {
        showError(err.message || "Could not send your request.");
      } finally {
        button.disabled = false;
        button.textContent = label;
      }
    });
  }

  Uriel.ready(() => document.querySelectorAll("[data-request-form]").forEach(initRequestForm));
})();
