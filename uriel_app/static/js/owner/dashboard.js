/* Uriel owner pages: the dashboard: messages, tabs (kept in the address, e.g. /admin#items), saving forms,
 * delete / publish / edit buttons, request filters and status changes.
 * Uses static/js/owner/core.js. */
(function () {
  "use strict";
  const { NOTICE_KEY, csrfToken, call, json, setBusy, swReady } = window.UrielOwner;
  const dash = document.querySelector("[data-dashboard]");
  if (!dash) return;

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

  Object.assign(window.UrielOwner, { notify, done, act });
})();
