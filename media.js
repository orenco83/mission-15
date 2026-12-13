// Only reviewed entries with complete provenance can replace a schematic.
const library = Object.create(null);
function approvedClip(name, entry = library[name]) {
  const slug = name.toLowerCase().replace(/ /g, "-");
  return (
    entry?.name === name &&
    entry.review === "approved" &&
    [
      "generator",
      "date",
      "reference",
      "source",
      "terms",
      "reviewer",
      "description",
    ].every((k) => typeof entry[k] === "string" && entry[k].trim()) &&
    Number.isFinite(entry.seconds) &&
    entry.seconds > 0 &&
    entry.file === "assets/exercises/" + slug + ".mp4"
  );
}
function exerciseMedia(name) {
  const fallback =
    "<div><small>Schematic · realistic video unavailable</small>" +
    illustration(name) +
    "</div>";
  const clip = library[name];
  if (!approvedClip(name)) return fallback;
  // User-initiated playback also respects reduced motion. Keep fallback until loaded.
  return (
    '<div><video class="pose" controls playsinline muted loop preload="none" aria-label="' +
    esc(clip.description) +
    '" src="' +
    esc(clip.file) +
    '" onloadeddata="this.nextElementSibling.hidden=true" onerror="this.hidden=true;this.nextElementSibling.hidden=false"></video>' +
    fallback +
    "</div>"
  );
}
