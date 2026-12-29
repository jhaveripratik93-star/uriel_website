/* Uriel owner pages: the "Notifications on this phone" panel (turn on, turn off, send a test).
 * Uses static/js/owner/core.js. */
(function () {
  "use strict";
  const { NOTICE_KEY, csrfToken, call, json, setBusy, swReady } = window.UrielOwner;
  const { notify, done } = window.UrielOwner;
  const dash = document.querySelector("[data-dashboard]");
  if (!dash) return;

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
})();
