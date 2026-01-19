const CACHE = 'ra-cache-v2';
// Compute base path so the SW works on subpaths (e.g., GitHub Pages project sites)
const SCOPE = self.registration.scope; // e.g., https://user.github.io/repo/
const BASE = new URL('.', SCOPE).pathname.replace(/\/$/, ''); // '/repo' or ''
const p = (path) => BASE + (path.startsWith('/') ? path : '/' + path);

const ASSETS = [
  p('/'),
  p('/index.html'),
  p('/assets/styles.css'),
  p('/scripts/main.js'),
  p('/favicon.svg'),
  p('/assets/logo.svg'),
  p('/lectures/index.html'),
  p('/exercises/index.html'),
  p('/resources.html'),
  p('/syllabus.html'),
  p('/search-index.json'),
  p('/manifest.webmanifest'),
  p('/sw.js')
];
const ASSET_SET = new Set(ASSETS);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin === location.origin) {
    // Cache-first for known assets
    if (ASSET_SET.has(url.pathname)) {
      e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
      return;
    }
    // Network-first for navigations with offline fallback
    if (e.request.mode === 'navigate') {
      e.respondWith(
        fetch(e.request).then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
          return res;
        }).catch(() => caches.match(p('/index.html')))
      );
      return;
    }
  }
  // Default: try cache then network and cache the result
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }))
  );
});
