// Review mode is explicit, per URL, and never persisted as an approval.
const reviewing = new URLSearchParams(location.search).get("review") === "1";
function validAsset(name, entry) {
  const slug = name.toLowerCase().replace(/ /g, "-");
  const still = entry?.seconds === 0;
  return (
    entry?.name === name &&
    /^[a-z-]+$/.test(slug) &&
    ["generator", "date", "reference", "source", "terms", "description"].every(
      (k) => typeof entry[k] === "string" && entry[k].trim(),
    ) &&
    (still || (Number.isFinite(entry.seconds) && entry.seconds > 0)) &&
    entry.file === "assets/exercises/" + slug + (still ? ".png" : ".mp4")
  );
}
function approvedClip(name, entry = library[name]) {
  return (
    validAsset(name, entry) &&
    entry.review === "approved" &&
    typeof entry.reviewer === "string" &&
    !!entry.reviewer.trim()
  );
}
function available(name) {
  const entry = library[name];
  return (
    approvedClip(name) ||
    (reviewing && validAsset(name, entry) && entry.review === "pending")
  );
}
function exerciseMedia(name) {
  const fallback =
    "<div><small>Schematic · realistic video unavailable</small>" +
    illustration(name) +
    "</div>";
  if (!available(name)) return fallback;
  const clip = library[name],
    label = esc(clip.description);
  const error =
    'onerror="this.hidden=true;this.nextElementSibling.hidden=false"';
  const ready = "this.nextElementSibling.hidden=true";
  const preview = approvedClip(name)
    ? ""
    : "<small>AI preview · technique unverified</small>";
  const media =
    clip.seconds === 0
      ? `<img class="pose study" alt="${label}" loading="lazy" src="${clip.file}" onload="${ready}" ${error}>`
      : `<video class="pose study" controls playsinline muted loop preload="metadata" aria-label="${label}" src="${clip.file}" onloadeddata="${ready}" ${error}></video>`;
  return (
    "<div>" +
    preview +
    media +
    fallback.replace("<div>", "<div hidden>") +
    "</div>"
  );
}
document.addEventListener(
  "play",
  (e) => {
    if (e.target.tagName === "VIDEO")
      document.querySelectorAll("video").forEach((v) => {
        if (v !== e.target) v.pause();
      });
  },
  true,
);
function initMedia() {
  const files = Object.keys(library)
    .filter(available)
    .map((k) => library[k].file);
  if (!files.length) return;
  const panel = document.querySelector("#downloads");
  panel.hidden = false;
  if (reviewing) document.querySelector("#review").hidden = false;
  const status = panel.querySelector("output");
  const buttons = panel.querySelectorAll("button");
  async function manage(remove) {
    buttons.forEach((b) => (b.disabled = true));
    try {
      if (remove) {
        await caches.delete(mediaCache);
        status.textContent = "Offline copies removed.";
        return;
      }
      const cache = await caches.open(mediaCache);
      let bytes = 0,
        count = 0;
      for (const file of files) {
        status.textContent = "Saving " + (count + 1) + " / " + files.length;
        const response =
          (await cache.match(file)) ||
          (await fetch(file, { redirect: "error" }));
        if (
          response.status !== 200 ||
          !response.headers
            .get("Content-Type")
            ?.startsWith(file.endsWith(".png") ? "image/png" : "video/mp4")
        )
          throw Error();
        bytes += (await response.clone().blob()).size;
        if (bytes > 16 * 1024 * 1024) throw Error();
        await cache.put(file, response);
        count++;
      }
      status.textContent =
        count + " files saved. Reopen after the app update finishes.";
    } catch {
      status.textContent =
        "Could not finish. Check your connection and available storage, then retry.";
    } finally {
      buttons.forEach((b) => (b.disabled = false));
    }
  }
  buttons[0].onclick = () => manage(false);
  buttons[1].onclick = () => manage(true);
}
