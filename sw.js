/* Pago Seguro — service worker: app disponible offline */
const CACHE = "pago-seguro-v3";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Navegación (abrir la app): red primero, caché solo si no hay internet.
// Así cada actualización publicada llega de inmediato.
// Demás recursos (fuentes, íconos): caché primero con revalidación en segundo plano.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;

  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const clone = res.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, clone)));
          return res;
        })
        .catch(() => caches.match(e.request).then((c) => c || caches.match("./index.html")))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then((cached) => {
      const fresh = fetch(e.request)
        .then((res) => {
          if (res && res.status === 200 && (res.type === "basic" || res.type === "cors")) {
            const clone = res.clone();
            e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, clone)));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fresh;
    })
  );
});
