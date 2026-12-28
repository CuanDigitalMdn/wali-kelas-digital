
const CACHE_NAME = "wali-kelas-digital-v3";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./assets/css/style.css",
  "./assets/js/database.js",
  "./assets/js/app.js",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png"
];

// Memasang cache baru
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
  );

  self.skipWaiting();
});

// Menghapus cache lama
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key =>
            key.startsWith("wali-kelas-digital-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      )
    )
  );

  self.clients.claim();
});

// Mengambil file terbaru dari server untuk halaman dan kode aplikasi
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;

  const file = url.pathname;

  const filePenting =
    file.endsWith(".html") ||
    file.endsWith(".js") ||
    file.endsWith(".css");

  if (filePenting) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();

            event.waitUntil(
              caches.open(CACHE_NAME).then(cache =>
                cache.put(event.request, copy)
              )
            );
          }

          return response;
        })
        .catch(async () => {
          const cached = await caches.match(event.request);

          if (cached) return cached;

          if (event.request.mode === "navigate") {
            return caches.match("./index.html");
          }

          return Response.error();
        })
    );

    return;
  }

  // File gambar dan aset lainnya menggunakan cache terlebih dahulu
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      return fetch(event.request);
    })
  );
});
