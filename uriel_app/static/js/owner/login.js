/* Uriel owner pages: the owner login form.
 * Uses static/js/owner/core.js. */
(function () {
  "use strict";
  const { NOTICE_KEY, csrfToken, call, json, setBusy, swReady } = window.UrielOwner;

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
})();
