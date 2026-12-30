/* QRules service worker
   App shell: cache first, refreshed in the background.
   Pages: network first, cached shell when offline.
   Fonts are self-hosted (/assets/fonts) and served by the same-origin rule below.
   Anything else (payment providers, Solana, /api/*): network only, never cached. */
const today = new Date();
const KEY = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
const VERSION = "evias-playhouse-v1.0.0-" + KEY; // cache reset once every day
const SHELL = [
  // HTML / Files
  "/",
  "/manifest.webmanifest",
  "/assets/main.min.css",
  // JavaScript
  "/assets/logger.js",
  "/assets/alpinejs.min.js",
  "/assets/threejs.min.js",
  // Fonts
  "/assets/fonts/Inter.css",
  "/assets/fonts/Inter_18pt-Bold.ttf",
  "/assets/fonts/Inter_18pt-Italic.ttf",
  "/assets/fonts/Inter_18pt-Medium.ttf",
  "/assets/fonts/Inter_18pt-Regular.ttf",
  "/assets/fonts/Inter_18pt-SemiBold.ttf",
  // Images
  "/assets/images/icon-192.png",
  "/assets/images/icon-512.png",
  "/assets/images/maskable-192.png",
  "/assets/images/maskable-512.png",
  "/assets/images/apple-touch-icon.png",
  "/assets/images/favicon-32.png",
  "/assets/images/playhouse-logo.png",
  "/assets/images/playhouse-cover.png",
  "/assets/images/evias-donations.png",
  "/assets/images/evias-thankyou.png",
  "/assets/images/tipjar-donations-logo.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "skipWaiting") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Page loads: network first, fall back to the cached shell (also covers pass links opened offline).
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("/index.html")))
    );
    return;
  }

  // Own files: cache first, update in the background. API routes stay network-only.
  if (url.origin === self.location.origin && !url.pathname.startsWith("/api/")) {
    event.respondWith(
      caches.open(VERSION).then((c) =>
        c.match(req).then((hit) => {
          const net = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
          return hit || net;
        })
      )
    );
  }
  // Everything else goes straight to the network.
});
