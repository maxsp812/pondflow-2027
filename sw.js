// PondFlow 2027 service worker. Bump VERSION on every deploy to force clients to refresh.
const VERSION = 'pondflow-2027-v1.2.1';
const SHELL = [
  './', './index.html', './styles.css', './manifest.json', './firebaseConfig.js',
  './js/app.js', './js/store.js', './js/stats.js', './js/frog.js', './js/pond.js',
  './js/confetti.js', './js/youtube.js', './js/sync.js',
  './js/quotes.js', './js/atmosphere.js', './js/celebrations.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-180.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Firebase SDK modules from gstatic: cache-first so sync still boots offline.
  if (url.hostname === 'www.gstatic.com') {
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin !== location.origin) return; // APIs / thumbnails go straight to network

  // Same-origin: network first (so GitHub Pages/Netlify/Vercel updates arrive), cache fallback offline.
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
