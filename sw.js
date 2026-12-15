const V = "cadastros-remedio-v8";
const ARQUIVOS = ["./", "./index.html", "./medicamentos.html", "./backup.html", "./styles.css", "./app.js", "./manifest.json", "./icon.svg", "./icon-192-v2.png", "./icon-512-v2.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(V).then(cache => cache.addAll(ARQUIVOS)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== V).map(key => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then(response => {
        const copy = response.clone();
        caches.open(V).then(cache => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
