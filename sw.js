const CACHE_NAME = "apni-bus-uk-v11";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./passenger.html",
  "./driver.html",
  "./conductor.html",
  "./depot.html",
  "./styles.css",
  "./engine.js",
  "./vendor/leaflet/leaflet.js",
  "./vendor/leaflet/leaflet.css",
  "./manifest.webmanifest"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      // Both demos share one site address, so only remove this demo's own old files
      Promise.all(keys.filter((k) => k.startsWith("apni-bus-uk-") && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;
  if (reqUrl.pathname.startsWith("/api/")) return;

  event.respondWith(
    fetch(event.request)
      .then((resp) => {
        if (resp && resp.ok) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        }
        return resp;
      })
      // The phone screens open as passenger.html?embed=1, but are saved as passenger.html
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
