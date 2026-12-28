// Only a previously registered copy of the retired project worker requests this URL.
// The installer registers no worker. No other Pages cache or user library is touched.
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  const scope = self.registration.scope;
  if (new URL(scope).pathname === "/Attune/") {
    try { await caches.delete("attune-shell-" + scope + "-13b40bf5286acaf4"); } catch {}
    await self.registration.unregister();
  }
})()));
