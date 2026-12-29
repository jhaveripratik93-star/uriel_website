/* Uriel owner app: background script (service worker).
 * Shows a notification when the site sends one (a new design request), and opens the dashboard
 * when it is tapped. It does not cache pages, so the owner always sees live data. */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data && event.data.text() }; }
  event.waitUntil(
    self.registration.showNotification(data.title || "Uriel Diamonds", {
      body: data.body || "You have a new design request.",
      icon: "/static/img/icon-192.png",
      badge: "/static/img/icon-48.png",
      tag: data.tag || "uriel",
      renotify: true,
      data: { url: data.url || "/admin#requests" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data && event.notification.data.url ? event.notification.data.url : "/admin#requests", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if (new URL(w.url).pathname.startsWith("/admin")) {
          return w.navigate(url).then((c) => (c || w).focus()).catch(() => w.focus());
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
