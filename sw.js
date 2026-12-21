const CACHE_NAME = 'hextube-shell-v2';

// Same-origin UI files needed for the offline shell.
// Remove or rename any file here that does not exist in /HEXTube-Downloader/.
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];

// External hosts or path patterns that must NEVER be cached.
const BYPASS_HOST_PATTERNS = [
  /piped/i,
  /invidious/i,
  /cobalt/i,
  /tikwm/i,
  /fxtwitter/i,
  /googlevideo/i,
  /ytimg/i,
  /sndcdn/i,
  /cdninstagram/i,
  /fbcdn/i,
  /twimg/i,
  /jsdelivr\.net/i,
  /unpkg\.com/i
];

function shouldBypassCache(request, url) {
  if (request.method !== 'GET') return true;
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;

  // Bypass all cross-origin requests (APIs, video/audio streams, CDNs, ffmpeg.wasm).
  if (url.origin !== self.location.origin) return true;

  // Also bypass any same-origin API/stream/range routes if you add proxies later.
  if (request.headers.has('range')) return true;
  if (/\/(api|stream|download|proxy)(\/|$)/i.test(url.pathname)) return true;

  return BYPASS_HOST_PATTERNS.some((re) => re.test(url.hostname));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Use per-item add so one missing optional icon doesn't abort install.
      await Promise.allSettled(
        SHELL_ASSETS.map((asset) => cache.add(new Request(asset, { cache: 'reload' })))
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (shouldBypassCache(request, url)) {
    return; // Let the browser hit the network directly without touching Cache Storage.
  }

  // 1. HTML / Page navigations: Network-first, fallback to cached index.html offline.
  if (request.mode === 'navigate' || request.destination === 'document') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || caches.match('./index.html') || caches.match('./');
        })
    );
    return;
  }

  // 2. Same-origin UI assets: Cache-first, populate cache on first successful fetch.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request).then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
