/* 文澜可视化页的离线缓存。
 * 仅缓存同源静态资源、selected.json 与访问过的封面；
 * 修改数据或页面后请同步提升 CACHE_NAME。
 */
const CACHE_NAME = 'wenlan-visualization-v2';
const DATA_URL = new URL('../../data/raw/selected.json', self.location.href).href;
const CHINESE_DATA_URL = new URL('../../data/raw/chinese_works.json', self.location.href).href;
const SHELL = [
  './',
  './index.html',
  './chinese.html',
  './style.css',
  './chinese.css',
  './app.js',
  './chinese.js',
  './manifest.webmanifest',
  './manifest-chinese.webmanifest',
  './favicon.svg',
  './icon-192.png',
  './icon-512.png',
  './vendor/echarts.min.js',
  DATA_URL,
  CHINESE_DATA_URL,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;

    try {
      const response = await fetch(request);
      if (response && response.ok && new URL(request.url).origin === self.location.origin) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
      }
      return response;
    } catch (error) {
      if (request.mode === 'navigate') {
        const fallback = await caches.match('./index.html');
        if (fallback) return fallback;
      }
      throw error;
    }
  })());
});
