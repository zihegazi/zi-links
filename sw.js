// Created: 2026-12-05 11:17 (Suez Egypt) [ Zi HegaZi ]

// Zi_LINK service worker — bump VERSION whenever you change index.html so phones pick up the update.
const VERSION = "zi-link-v26.12.5";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];
const CDN_OK = ["https://cdnjs.cloudflare.com/"];

self.addEventListener("install", e => {
  // Each file is cached on its own: one missing file must not make the whole install fail
  e.waitUntil(
    caches.open(VERSION)
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k.startsWith("zi-link-") && k !== VERSION)
          .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // App shell (same origin): network first, fall back to this app's cache when offline.
  if (url.origin === location.origin) {
    e.respondWith(
      caches.open(VERSION).then(cache =>
        fetch(req).then(res => {
          if (res.ok) {
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        }).catch(() =>
          cache.match(req, { ignoreSearch: true })
            .then(r => r || cache.match("index.html"))
        )
      )
    );
    return;
  }

  // xlsx library from cdnjs: cache first.
  if (CDN_OK.some(p => req.url.startsWith(p))) {
    e.respondWith(
      caches.open(VERSION).then(cache =>
        cache.match(req).then(hit =>
          hit || fetch(req).then(res => {
            if (res.ok) {
              cache.put(req, res.clone()).catch(() => {});
            }
            return res;
          })
        )
      )
    );
  }

  // Everything else goes straight to the network.
});
