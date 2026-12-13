const CACHE = "mission15-v1.2.1";
const shell = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg",
  "./apple-touch-icon.png",
  "./app.js",
  "./media.js",
  "./guided.js",
];
const urls = new Set(
  shell.map((file) => new URL(file, self.registration.scope).href),
);
// Let open workouts finish on the old worker before activating the new shell.
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(
          [...urls].map((url) => new Request(url, { cache: "reload" })),
        ),
      ),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => /^mission15-v\d+(\.\d+)*$/.test(k) && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET") return;
  if (request.mode === "navigate") url.search = "";
  if (!urls.has(url.href)) return;
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(url.href))
      .then((hit) => hit || fetch(request)),
  );
});
