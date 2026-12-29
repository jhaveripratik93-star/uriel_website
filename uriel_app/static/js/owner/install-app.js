/* Uriel owner pages: the /app install page (Install app button on Android, Safari steps on iPhone).
 * Uses static/js/owner/core.js. */
(function () {
  "use strict";
  const { NOTICE_KEY, csrfToken, call, json, setBusy, swReady } = window.UrielOwner;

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
})();
