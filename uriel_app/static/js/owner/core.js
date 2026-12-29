/* Uriel owner pages: helpers shared by static/js/owner/*.js (talking to the server, busy buttons),
 * and the owner app's background script. Loaded first (see OWNER_SCRIPTS in utils/assets.py). */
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

  window.UrielOwner = { NOTICE_KEY, csrfToken, call, json, setBusy, swReady };
})();
