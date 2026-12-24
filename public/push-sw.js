// Notifications only. No "fetch" handler and no cache on purpose: this file
// must never get between the app and its newest version.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim())
);

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data?.json() ?? {};
  } catch {
    // iOS requires every push to show something, so fall through to defaults
  }
  event.waitUntil(
    self.registration.showNotification(data.title ?? "WatchList", {
      body: data.body ?? "Something on your list is available.",
      icon: "/icons/icon-192.png",
      tag: data.tag,
      data: { url: data.url ?? "/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url ?? "/", self.location.origin);
  event.waitUntil(
    (async () => {
      const [client] = await self.clients.matchAll({ type: "window" });
      if (client) {
        try {
          await client.focus();
          await client.navigate(url.href);
          return;
        } catch {
          // the window went away — open a new one below
        }
      }
      await self.clients.openWindow(url.href);
    })()
  );
});
