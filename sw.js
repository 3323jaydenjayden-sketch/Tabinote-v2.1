const CACHE_NAME = 'tabinote-v2.1';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/main.js',
  './js/firebase.js',
  './js/state.js',
  './js/ui.js',
  './js/weather.js',
  './js/itinerary.js',
  './js/tickets.js',
  './js/budget.js',
  './js/checklist.js',
  './js/tools.js',
  './js/export-image.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // API 與 Firebase 走網路優先，避免舊資料干擾
  if (
    url.origin !== location.origin ||
    url.hostname.includes('firebase') ||
    url.hostname.includes('open-meteo') ||
    url.hostname.includes('nominatim')
  ) {
    event.respondWith(
      fetch(request).catch(() => caches.match(request))
    );
    return;
  }

  // 本站靜態檔案走快取優先並背景更新
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
