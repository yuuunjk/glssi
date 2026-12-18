/* 바른글씨 — 오프라인에서도 열리도록 앱 껍데기만 캐시합니다. */
/* 11 — 📱 2026-12-18 — 매니페스트 orientation 필드를 아예 제거해 안드로이드 폰 세로 고정 시에도 센서 회전(auto-rotate)이 먹도록 함. 화면 버전 그대로, 캐시만 올림 */
var CACHE = 'bg-v1.0.0-11';
var SHELL = [
  './',
  './index.html',
  './data.js?v=1.0.0-11',
  './app.js?v=1.0.0-11',
  './manifest.webmanifest',
  './assets/GangwonModuLight-sub.woff2',
  './assets/NanumBarunGothic-sub.woff2',
  './assets/NanumBarunGothicBold-sub.woff2',
  './assets/BusanDandiM-sub.woff2',
  './assets/BusanDandiB-sub.woff2',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
      return caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // 문서는 네트워크 우선(새 버전이 바로 반영), 나머지는 캐시 우선
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') >= 0) {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
      return res;
    }).catch(function () {
      return caches.match('./index.html').then(function (r) { return r || Response.error(); });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    });
  }));
});
