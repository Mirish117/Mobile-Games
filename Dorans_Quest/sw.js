/* Doran's Quest service worker.
   Always tries the network first (bypassing the HTTP cache) so a new version on GitHub reaches
   home-screen installs right away; falls back to the cached copy when offline. */
const V = 'dorans-quest-v15';
const FILES = ['./', 'index.html', 'classic.html', 'css/style.css', 'js/levels.js', 'js/stages.js', 'js/atlas.js', 'js/atlas2.js', 'js/art.js', 'js/bossrig.js', 'js/bossanim.js', 'js/bosses2.js', 'js/sheetart.js', 'js/audio.js', 'js/core.js', 'js/fx.js', 'js/game.js', 'js/map.js', 'js/main.js',
  'assets/sprites.png', 'assets/sprites2.png', 'assets/scene_glacier.jpg', 'assets/bosses.png', 'assets/scene_forest.jpg', 'assets/scene_ruins.jpg', 'assets/hero_hd.webp', 'assets/portrait.jpg',
  'assets/kit/forest/far.jpg', 'assets/kit/forest/mid.webp', 'assets/kit/forest/tiles.png', 'assets/kit/ruins/far.jpg', 'assets/kit/ruins/mid.webp', 'assets/kit/ruins/tiles.png', 'assets/kit/castle/far.jpg', 'assets/kit/castle/mid.webp', 'assets/kit/castle/tiles.png', 'assets/kit/frost/far.jpg', 'assets/kit/frost/mid.webp', 'assets/kit/frost/tiles.png',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-180.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).catch(() => { })); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(self.location.origin)) return;
  // code and pages get a one-off query so GitHub's servers can't hand back a cached old copy either
  const u = new URL(r.url), code = r.mode === 'navigate' || /(\/|\.(html|js|css|json|webmanifest))$/.test(u.pathname);
  if (code) u.searchParams.set('_', Date.now());
  e.respondWith(fetch(code ? new Request(u.href, { credentials: 'same-origin' }) : r, { cache: 'no-store' }).then(res => { if (res && res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r, { ignoreSearch: true })));
});
