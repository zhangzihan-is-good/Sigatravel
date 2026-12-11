/* Cache only this trip's public app shell. Shared progress always uses the network. */
'use strict';

const CACHE_PREFIX = 'sigatravel-app-';
// Bump this version when publishing shell changes that should offer a page update.
const CACHE_NAME = `${CACHE_PREFIX}v3`;
const APP_ROOT = new URL('./', self.registration.scope);
const INDEX_URL = new URL('index.html', APP_ROOT).href;
const SHELL_FILES = [
  './',
  'index.html',
  'config.js',
  'app.css',
  'app.js',
  'assets/travel-companions.webp',
];
const SHELL_URLS = SHELL_FILES.map(file => new URL(file, APP_ROOT).href);
const SHELL_PATHS = new Set(SHELL_URLS.map(url => new URL(url).pathname));

self.addEventListener('install', event => {
  // addAll commits its batch atomically: a failed download must not activate a partial shell.
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_URLS)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  // Never intercept API requests, third-party tiles, or mutations, even while offline.
  if (request.method !== 'GET' || url.origin !== APP_ROOT.origin || !SHELL_PATHS.has(url.pathname)) return;

  const isNavigation = request.mode === 'navigate';
  if (isNavigation && url.pathname !== APP_ROOT.pathname && url.href.split('?')[0] !== INDEX_URL) return;

  const cacheKey = isNavigation ? INDEX_URL : new URL(url.pathname, APP_ROOT.origin).href;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (isNavigation && response.status >= 500) {
        const saved = await cache.match(cacheKey) || await cache.match(APP_ROOT.href);
        if (saved) return saved;
      }
      if (response.ok) {
        // A failed cache write must not prevent a successful online request.
        event.waitUntil(cache.put(cacheKey, response.clone()).catch(() => {}));
      }
      return response;
    } catch {
      const saved = await cache.match(cacheKey);
      if (saved) return saved;
      if (isNavigation) {
        const rootPage = await cache.match(APP_ROOT.href);
        if (rootPage) return rootPage;
      }
      return new Response('当前离线，请联网后重新打开旅行页面。', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
  })());
});
