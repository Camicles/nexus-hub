// Keeps a copy of the page so it opens quickly and works with a poor signal.
// The network is tried first, so updates show up straight away.
const CACHE = "nexus-hub-1";
const FILES = ["./", "index.html", "themes.css", "style.css", "app.js", "manifest.webmanifest", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (ev) => {
	ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (ev) => ev.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (ev) => {
	if (ev.request.method !== "GET" || new URL(ev.request.url).origin !== location.origin) return;
	ev.respondWith(fetch(ev.request).then((res) => {
		if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(ev.request, copy)); }
		return res;
	}).catch(() => caches.match(ev.request, { ignoreSearch: true })));
});
