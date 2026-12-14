const CACHE_NAME = "uz-converter-v1";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./converter.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./libs/pdf.min.js",
  "./libs/pdf.worker.min.js",
  "./libs/mammoth.browser.min.js",
  "./libs/docx.umd.js",
  "./libs/jspdf.umd.min.js",
  "./libs/html2canvas.min.js",
  "./libs/tesseract.min.js",
  "./libs/tesseract/worker.min.js",
  "./libs/tesseract/tesseract-core-lstm.wasm.js",
  "./libs/tesseract/tesseract-core-simd-lstm.wasm.js",
  "./libs/tesseract/tesseract-core-simd.wasm",
  "./libs/tesseract/tesseract-core-simd.wasm.js",
  "./libs/tesseract/tesseract-core.wasm",
  "./libs/tesseract/tesseract-core.wasm.js",
  "./libs/tessdata/uzb.traineddata.gz"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          if (!response || response.status !== 200) return response;
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => {
          if (event.request.mode === "navigate") {
            return caches.match("./index.html");
          }
          return new Response("", { status: 503, statusText: "Offline" });
        });
    })
  );
});
