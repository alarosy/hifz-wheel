/* Opens the page from this device first, so it works offline, and fetches the newer copy in the background for the next visit. */
const CACHE = "ajala-3", FILES = ["./", "firebase-config.js", "sync.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "maskable-512.png", "apple-touch-icon.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: "reload"})))).then(() => self.skipWaiting())));
/* Puts back whatever is missing: another site on this address may clear our cache when it updates. */
const mend = () => caches.open(CACHE).then(c => Promise.all(FILES.map(async f => { const u = new URL(f, self.registration.scope).href; if (await c.match(u)) return; const a = await fetch(u, {cache: "no-cache"}); if (a.ok && !a.redirected) await c.put(u, a); })));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ajala-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || !r.url.startsWith(self.registration.scope)) return;
  const key = r.mode === "navigate" ? self.registration.scope : r.url.split(/[?#]/)[0];
  const fresh = caches.open(CACHE).then(c => fetch(key, {cache: "no-cache"}).then(async a => { if (a.ok && !a.redirected) await c.put(key, a.clone()); return a; }));
  e.waitUntil(fresh.then(() => r.mode === "navigate" ? mend() : null).catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || fresh));
});
