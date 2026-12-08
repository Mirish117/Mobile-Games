/* Doran's Quest service worker: network-first for code (so GitHub updates arrive), cached copy when offline. */
const V = 'dorans-quest-v4';
const FILES = ['./', 'index.html', 'css/style.css', 'js/levels.js', 'js/atlas.js', 'js/art.js', 'js/sheetart.js', 'assets/sprites.png', 'assets/bg_forest.jpg', 'assets/bg_ruins.jpg', 'assets/bg_castle.jpg', 'assets/scene_forest.jpg', 'assets/scene_ruins.jpg', 'assets/hero.jpg', 'assets/portrait.jpg', 'js/audio.js', 'js/game.js', 'js/map.js', 'js/main.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-180.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).catch(() => { })); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(r).then(res => { if (res && res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r)));
});
