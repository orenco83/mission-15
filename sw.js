importScripts("./library.js");
const CACHE = "mission15-v1.5.9";
const shell = [
  "./",
  "./index.html",
  "./style.css",
  "./routines.png",
  "./review.html",
  "./illustrated/index.html",
  "./manifest.json",
  "./icon.svg",
  "./apple-touch-icon.png",
  "./history-store.js",
  "./app.js",
  "./media.js",
  "./library.js",
  "./guided.js",
  ...Object.values(studies).map(file => file.replace(".mp4", ".webp")),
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
            .filter(
              (k) =>
                (k.startsWith("mission15-media-") && k !== mediaCache) ||
                (/^mission15-v\d+(\.\d+)*$/.test(k) && k !== CACHE),
            )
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
  if (mediaURLs.has(url.href)) {
    event.respondWith(mediaResponse(request));
    return;
  }
  if (!urls.has(url.href)) return;
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(url.href))
      .then((hit) => hit || fetch(request)),
  );
});

const mediaURLs = new Set(
  [...Object.values(library).map(entry => entry.file), ...Object.values(studies)].map(
    file => new URL(file, self.registration.scope).href,
  ),
);
async function mediaResponse(request) {
  // Some hosts ignore Range on the first network request. Safari probes bytes 0-1.
  const cached = await caches.match(request.url, { cacheName: mediaCache });
  // Keep ordinary streaming requests on the browser's native response path.
  if (!cached && !/^bytes=\d+-\d+$/i.test(request.headers.get("range") || ""))
    return fetch(request);
  const hit = cached || await fetch(request);
  if (hit.status !== 200) return hit;
  const range = request.headers.get("range");
  if (!range) return hit;
  // iOS can probe the first two bytes before requesting the rest of a movie.
  const blob = await hit.blob(),
    size = blob.size;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range);
  if (!match || (!match[1] && !match[2])) return hit;
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, size - Number(match[2]));
  const end =
    match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  if (start > end)
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + size },
    });
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Type": blob.type,
      "Content-Length": String(end - start + 1),
      "Content-Range": `bytes ${start}-${end}/${size}`,
    },
  });
}
