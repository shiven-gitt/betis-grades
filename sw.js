/* opens instantly and offline: serve the saved copy; a new release replaces the whole set at once */
const STORE = 'beti-b7ce5379', FILES = ["./", "app.js", "bar.js", "beti/dark/B.webp", "beti/dark/eti.webp", "beti/dark/glow.webp", "beti/dark/ink.webp", "beti/dark/logo.webp", "beti/dark/name.webp", "beti/dark/orb.webp", "beti/light/B.webp", "beti/light/eti.webp", "beti/light/glow.webp", "beti/light/ink.webp", "beti/light/logo.webp", "beti/light/name.webp", "beti/light/orb.webp", "data.json", "glass.js", "intro.js", "manifest.webmanifest"];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(STORE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== STORE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(STORE).then(c => c.match(e.request, {ignoreSearch: true})).then(kept => kept || fetch(e.request)));
});
