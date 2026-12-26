// Bomb Dropping: offline helper.
// The first visit saves the game on the device, so it keeps working with no internet.
const CACHE = 'bomb-dropping-ee01791d48';
const FILES = ['./', './index.html', './three.min.js', './manifest.webmanifest',
  './icon-180.png', './icon-192.png', './icon-512.png', './bomb-dropping.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {   // throw away older saved copies
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('bomb-dropping-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPage = req.mode === 'navigate' || (url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname));
  if (isPage) {
    // the game page: get the newest copy when online (so updates arrive), the saved copy when offline
    const fresh = fetch(req).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
      return r;
    });
    const timeout = new Promise((_, no) => setTimeout(no, 3000));
    e.respondWith(Promise.race([fresh, timeout]).catch(() => caches.match('./index.html')).then(r => r || fresh));
    return;
  }
  // everything else (3D library, icons, fonts): saved copy first, else download and save it
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  })));
});
