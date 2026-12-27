/* Uriel Diamonds: owner login and dashboard.
 *
 * Forms marked data-api="/api/..." are sent with fetch (data-method sets POST/PUT). On success the
 * page reloads on the same tab and shows the data-ok message; on failure the error is shown and
 * nothing is lost from the form.
 */
(function () {
  "use strict";

  const NOTICE_KEY = "uriel-admin-notice";
  const csrfToken = () => {
    const input = document.getElementById("csrf") || document.querySelector("input[name=csrf_token]");
    return input ? input.value : "";
  };

  async function call(url, options) {
    const opts = { ...options, headers: { "X-CSRFToken": csrfToken(), Accept: "application/json", ...(options && options.headers) } };
    const res = await fetch(url, opts);
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && url !== "/api/admin/login") {
      location.reload(); // session ended: the page shows the login form
      throw new Error("Your session has ended. Please sign in again.");
    }
    if (!res.ok) throw new Error(data.error || "Request failed.");
    return data;
  }
  const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

  function setBusy(button, busy) {
    if (!button) return;
    if (busy) {
      button.dataset.label = button.textContent;
      button.textContent = button.dataset.busyText || "Saving…";
    } else if (button.dataset.label) {
      button.textContent = button.dataset.label;
    }
    button.disabled = busy;
  }

  // ── Owner app: register the background script (needed to install and for notifications) ──
  const swReady = "serviceWorker" in navigator
    ? navigator.serviceWorker.register("/sw.js", { scope: "/admin" }).then(() => navigator.serviceWorker.ready).catch(() => null)
    : Promise.resolve(null);

  // ── Install page (/app → /admin/install) ────────────────────────────────────

  const installBox = document.querySelector("[data-install]");
  if (installBox) {
    const part = (n) => installBox.querySelector(`[data-install-${n}]`);
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    const only = (name) => ["prompt", "android", "ios", "done"].forEach((n) => (part(n).hidden = n !== name));

    if (standalone) {
      location.replace("/admin#requests"); // already opened as the app
    } else if (isIOS) {
      only("ios");
    } else {
      // Show the manual steps unless the browser offers its own install prompt.
      only("android");
      const offer = () => window.__urielInstall && only("prompt");
      offer();
      window.addEventListener("uriel-install-ready", offer);
      part("btn").addEventListener("click", async () => {
        const ev = window.__urielInstall;
        if (!ev) return only("android");
        ev.prompt();
        const choice = await ev.userChoice.catch(() => ({ outcome: "dismissed" }));
        window.__urielInstall = null;
        only(choice.outcome === "accepted" ? "done" : "android");
      });
      window.addEventListener("appinstalled", () => only("done"));
    }
  }

  // ── Login ──────────────────────────────────────────────────────────────────

  const login = document.querySelector("[data-login-form]");
  if (login) {
    login.addEventListener("submit", async (e) => {
      e.preventDefault();
      const error = login.querySelector("[data-error]");
      const button = login.querySelector("[type=submit]");
      error.hidden = true;
      setBusy(button, true);
      try {
        await call("/api/admin/login", json("POST", { password: login.password.value }));
        location.reload();
      } catch (err) {
        error.textContent = err.message || "Login failed.";
        error.hidden = false;
        setBusy(button, false);
      }
    });
  }

  const dash = document.querySelector("[data-dashboard]");
  if (!dash) return;

  // ── Notifications on this phone ────────────────────────────────────────────

  const push = dash.querySelector("[data-push]");
  if (push) {
    const q = (s) => push.querySelector(s);
    const statusEl = q("[data-push-status]"), helpEl = q("[data-push-help]");
    const onBtn = q("[data-push-on]"), offBtn = q("[data-push-off]"), testBtn = q("[data-push-test]");
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

    const show = (status, help, buttons) => {
      statusEl.textContent = status;
      helpEl.textContent = help || "";
      helpEl.hidden = !help;
      onBtn.hidden = !buttons.includes("on");
      offBtn.hidden = !buttons.includes("off");
      testBtn.hidden = !buttons.includes("test");
    };
    const b64ToBytes = (s) => {
      const raw = atob((s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
      return Uint8Array.from(raw, (c) => c.charCodeAt(0));
    };
    const deviceLabel = () => {
      const ua = navigator.userAgent;
      const os = /Android/.test(ua) ? "Android" : isIOS ? "iPhone/iPad" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : "Device";
      const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "browser";
      return `${os} · ${br}${installed ? " (app)" : ""}`;
    };

    async function refresh() {
      if (!supported) {
        if (isIOS && !installed) {
          return show("Notifications need the app on your home screen.", "In Safari tap Share → Add to Home Screen, open Uriel Owner from the home screen, sign in, then come back here. Needs iOS 16.4 or newer.", []);
        }
        return show("This browser cannot show notifications.", "Use Chrome on Android, or Safari on iPhone (iOS 16.4 or newer) with the page added to the home screen.", []);
      }
      if (Notification.permission === "denied") {
        return show("Notifications are blocked for this site.", "Allow them in the phone's settings for this site or app (Settings → Notifications), then reload this page.", []);
      }
      const reg = await swReady;
      const sub = reg && (await reg.pushManager.getSubscription());
      if (sub) return show("On: this phone gets a notification for every new request.", "", ["test", "off"]);
      show("Off on this phone.", isIOS && !installed ? "On iPhone, add this page to the home screen first (Share → Add to Home Screen)." : "", ["on"]);
    }

    onBtn.addEventListener("click", async () => {
      setBusy(onBtn, true);
      try {
        if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications were not allowed.");
        const reg = await swReady;
        if (!reg) throw new Error("The notification service could not start. Reload the page and try again.");
        const { publicKey } = await call("/api/admin/push/key", { method: "GET" });
        let sub = await reg.pushManager.getSubscription();
        if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
        await call("/api/admin/push/subscribe", json("POST", { subscription: sub.toJSON(), label: deviceLabel() }));
        return done("Notifications are on for this phone. Tap \"Send a test\" to check.");
      } catch (err) {
        notify("", err.message || "Could not turn notifications on.");
      }
      setBusy(onBtn, false);
      refresh();
    });

    offBtn.addEventListener("click", async () => {
      setBusy(offBtn, true);
      try {
        const reg = await swReady;
        const sub = reg && (await reg.pushManager.getSubscription());
        if (sub) {
          await call("/api/admin/push/unsubscribe", json("POST", { endpoint: sub.endpoint }));
          await sub.unsubscribe();
        }
        return done("Notifications are off for this phone.");
      } catch (err) {
        notify("", err.message || "Could not turn notifications off.");
      }
      setBusy(offBtn, false);
      refresh();
    });

    testBtn.addEventListener("click", async () => {
      setBusy(testBtn, true);
      try {
        const r = await call("/api/admin/push/test", { method: "POST" });
        notify(`Test sent to ${r.sent} device${r.sent === 1 ? "" : "s"}. It should appear within a few seconds.`, "");
      } catch (err) {
        notify("", err.message || "The test could not be sent.");
      }
      setBusy(testBtn, false);
    });

    refresh();
  }

  // ── Messages ───────────────────────────────────────────────────────────────

  const errorBox = dash.querySelector("[data-notice-error]");
  const okBox = dash.querySelector("[data-notice-ok]");
  function notify(ok, error) {
    okBox.hidden = !ok;
    okBox.textContent = ok || "";
    errorBox.hidden = !error;
    errorBox.textContent = error || "";
    if (ok || error) (error ? errorBox : okBox).scrollIntoView({ block: "nearest" });
  }
  function done(message, tab) {
    sessionStorage.setItem(NOTICE_KEY, message || "Saved.");
    if (tab && tab !== currentTab()) location.hash = tab;
    location.reload();
  }
  async function act(fn, message, tab) {
    notify("", "");
    try {
      await fn();
      done(message, tab);
    } catch (err) {
      notify("", err.message || "Something went wrong.");
    }
  }

  // ── Tabs (kept in the address, e.g. /admin#items) ──────────────────────────

  const tabs = [...dash.querySelectorAll("[data-tab]")];
  const panels = [...dash.querySelectorAll("[data-panel]")];
  const currentTab = () => (location.hash || "#requests").slice(1);
  function showTab(id, clearNotice) {
    if (!tabs.some((t) => t.dataset.tab === id)) id = "requests";
    tabs.forEach((t) => t.setAttribute("aria-pressed", t.dataset.tab === id ? "true" : "false"));
    panels.forEach((p) => (p.hidden = p.dataset.panel !== id));
    if (clearNotice) notify("", "");
  }
  tabs.forEach((t) => t.addEventListener("click", () => {
    history.replaceState(null, "", "#" + t.dataset.tab);
    showTab(t.dataset.tab, true);
  }));
  window.addEventListener("hashchange", () => showTab(currentTab(), true));
  showTab(currentTab(), false);

  const saved = sessionStorage.getItem(NOTICE_KEY);
  if (saved) {
    sessionStorage.removeItem(NOTICE_KEY);
    notify(saved, "");
  }

  // ── Forms ──────────────────────────────────────────────────────────────────

  dash.querySelectorAll("form[data-api]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const button = form.querySelector("[type=submit]");
      setBusy(button, true);
      notify("", "");
      try {
        await call(form.dataset.api, { method: form.dataset.method || "POST", body: new FormData(form) });
        let message = form.dataset.ok;
        if (form.hasAttribute("data-promo-form")) {
          message = form.elements.enabled.checked
            ? "Promotion saved. It now shows on the home page, just below the top section."
            : "Promotion saved but hidden, because \"Show this promotion on the home page\" is not ticked.";
        }
        done(message, form.dataset.after);
      } catch (err) {
        notify("", err.message || "Something went wrong.");
        setBusy(button, false);
      }
    });
  });

  dash.addEventListener("click", (e) => {
    const del = e.target.closest("[data-delete]");
    if (del) {
      if (confirm(del.dataset.confirm || "Delete this?")) act(() => call(del.dataset.delete, { method: "DELETE" }), del.dataset.ok);
      return;
    }
    const pub = e.target.closest("[data-publish]");
    if (pub) {
      const published = pub.dataset.value === "true";
      act(() => call(pub.dataset.publish, json("PATCH", { published })), published ? "Published." : "Moved to drafts.");
      return;
    }
    const edit = e.target.closest("[data-edit]");
    if (edit) {
      const box = dash.querySelector(`[data-edit-box="${edit.dataset.edit}"]`);
      const open = box.hidden;
      box.hidden = !open;
      edit.setAttribute("aria-expanded", open ? "true" : "false");
      edit.textContent = open ? "Close" : edit.dataset.label || "Edit";
      return;
    }
    const cancel = e.target.closest("[data-close-edit]");
    if (cancel) {
      const id = cancel.dataset.closeEdit;
      dash.querySelector(`[data-edit-box="${id}"]`).hidden = true;
      const b = dash.querySelector(`[data-edit="${id}"]`);
      b.setAttribute("aria-expanded", "false");
      b.textContent = b.dataset.label || "Edit";
      return;
    }
    const make = e.target.closest("[data-make-journey]");
    if (make) {
      document.getElementById("requestId").value = make.dataset.makeJourney;
      history.replaceState(null, "", "#new");
      showTab("new", true);
      document.getElementById("title").focus();
      return;
    }
    if (e.target.closest("[data-logout]")) {
      call("/api/admin/logout", { method: "POST" }).finally(() => location.reload());
    }
  });

  // Requests: show all, or only one status.
  const reqFilters = [...dash.querySelectorAll("[data-req-filter]")];
  reqFilters.forEach((btn) => btn.addEventListener("click", () => {
    const want = btn.dataset.reqFilter;
    reqFilters.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
    let shown = 0;
    dash.querySelectorAll("[data-request]").forEach((card) => {
      const on = want === "all" || card.dataset.status === want;
      card.hidden = !on;
      if (on) shown++;
    });
    const empty = dash.querySelector("[data-req-empty]");
    if (empty) empty.hidden = shown > 0;
  }));

  dash.querySelectorAll("[data-status-url]").forEach((select) => {
    select.addEventListener("change", () => act(() => call(select.dataset.statusUrl, json("PATCH", { status: select.value })), "Status updated."));
  });

  dash.querySelectorAll("[data-spin-toggle]").forEach((box) => {
    box.addEventListener("change", () => {
      const hint = box.closest("form").querySelector("[data-spin-hint]");
      if (hint) hint.hidden = !box.checked;
    });
  });

  // ── Live previews ──────────────────────────────────────────────────────────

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
      const foot = el("div", "mt-auto pt-5");
      foot.append(el("span", "link-arrow", "Enquire"));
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
      const section = el("section", "bg-ivory-200 py-[84px] sm:py-[120px]");
      const grid = el("div", "wrap grid items-center gap-12 " + (image ? "lg:grid-cols-[1fr_1.15fr] lg:gap-[72px]" : "text-center"));
      const text = el("div");
      if (f.eyebrow.value.trim()) text.append(el("span", "eyebrow", f.eyebrow.value.trim()));
      text.append(el("h2", "h2 " + (image ? "" : "mx-auto max-w-[760px]"), headline));
      if (f.text.value.trim()) text.append(el("p", "lead " + (image ? "" : "mx-auto"), f.text.value.trim()));
      if (f.ctaLabel.value.trim() && f.ctaLink.value.trim()) text.append(el("span", "btn-ink mt-9", f.ctaLabel.value.trim()));
      grid.append(text);
      if (image) {
        const pic = el("div", "offset-panel rev flex justify-center");
        const img = el("img", "shot aspect-[4/3] w-full object-cover");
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
