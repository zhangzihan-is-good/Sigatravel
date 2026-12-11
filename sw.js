/* Retire previous offline workers without intercepting any page or API request. */
'use strict';

const RETIRED_CACHE_PREFIX = 'sigatravel-app-';

self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // These caches belong only to this travel page. Never clear other site data.
    try {
      const names = await caches.keys();
      await Promise.allSettled(names
        .filter(name => name.startsWith(RETIRED_CACHE_PREFIX))
        .map(name => caches.delete(name)));
    } catch (_) { /* Cache cleanup must not keep the old offline worker active. */ }
    // Replace an older controlling worker with this network-only retirement worker.
    try { await self.clients.claim(); } catch (_) {}
    try { await self.registration.unregister(); } catch (_) {}
  })());
});
