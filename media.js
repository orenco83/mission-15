// The display preference never changes an asset's review status.
const previewKey = "mission15-preview";
let reviewing = new URLSearchParams(location.search).get("review") === "1";
try {
  reviewing ||= localStorage.getItem(previewKey) === "true";
} catch {}

function setPreview(enabled) {
  reviewing = enabled;
  try {
    localStorage.setItem(previewKey, String(enabled));
  } catch {
    document.querySelector("#preferenceNote").hidden = false;
  }
  const url = new URL(location.href);
  if (enabled) url.searchParams.set("review", "1");
  else url.searchParams.delete("review");
  history.replaceState(null, "", url);
  initMedia();
  document.querySelector("#guided")?.removeAttribute("data-step");
  render();
}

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
const styleKey = "mission15-illustrated";
let illustrated = new URLSearchParams(location.search).get("illustrated");
try {
  illustrated ??= localStorage.getItem(styleKey);
} catch {}
// Existing preview users reopening the plain app may have no saved style.
illustrated = illustrated === "1" || (illustrated == null && reviewing &&
  !new URLSearchParams(location.search).has("review"));

// Remember the illustrated choice when a workout or its preview is opened.
// A plain launch (including Home Screen) has no query string.
function rememberInstructor() {
  const params = new URLSearchParams(location.search);
  if (!reviewing || !illustrated || params.get("review") !== "1" ||
      params.get("illustrated") !== "1") return;
  try {
    localStorage.setItem(styleKey, "1");
    localStorage.setItem(previewKey, "true");
  } catch {
    document.querySelector("#preferenceNote").hidden = false;
  }
}

function enableInstructor() {
  setIllustrated(true);
  setPreview(true);
}

function setIllustrated(enabled) {
  illustrated = enabled;
  const value = enabled ? "1" : "0";
  try {
    localStorage.setItem(styleKey, value);
  } catch {
    document.querySelector("#preferenceNote").hidden = false;
  }
  const url = new URL(location.href);
  url.searchParams.set("illustrated", value);
  history.replaceState(null, "", url);
  initMedia();
  render();
}

// A card can fail while it is still collapsed. Defer image decoding until open.
function cardBackup(media, name) {
  if (!media.isConnected) return;
  const slot = document.createElement("span");
  slot.dataset.frames = name;
  media.replaceWith(slot);
  if (media.tagName === "VIDEO") media.pause();
  const body = slot.closest(".body");
  if (body && !body.hidden) openCardFrames(body);
}
function openCardFrames(body) {
  const slot = body.querySelector("[data-frames]");
  if (slot) guidedBackup(slot, slot.dataset.frames);
  body.querySelector("canvas")?.setPlaying?.(!matchMedia("(prefers-reduced-motion: reduce)").matches);
}
function pauseCardFrames(except) {
  document.querySelectorAll("article canvas").forEach(canvas=>{
    if (canvas !== except) canvas.setPlaying?.(false);
  });
}
// WebKit can put its own play button over a paused inline video on iOS.
function useInstructorFrames(name) {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios && reviewing && illustrated && studies[name] && available(name);
}
function instructorSheet(name) {
  return studies[name].replace(".mp4", ".webp");
}
function guidedBackup(media, name, preparedImage) {
  if (!media.isConnected || !studies[name]) return;
  const card = media.closest(".body");
  const image = preparedImage || new Image();
  const canvas = document.createElement("canvas");
  canvas.className = "pose study";
  canvas.width = 384;
  canvas.height = 240;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", name + " illustrated demonstration");
  const label = media.previousElementSibling || document.createElement("small");
  if (!label.isConnected) media.before(label);
  label.textContent = media.hasAttribute("data-frames")
    ? "Illustrated study · technique unverified" : "Illustrated backup · technique unverified";
  media.replaceWith(canvas);
  if (media.tagName === "VIDEO") media.pause();
  const context = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const duration = alternatingSides[name] || name === "Thoracic rotations" ? 6000 :
    ["Push-ups", "Bodyweight squats"].includes(name) ? 3600 : 4000;
  let elapsed = 0, last = 0, frame = -1, request = 0, playing = false;
  let control;
  if (card) {
    control = document.createElement("button");
    control.className = "text cardPlayback";
    canvas.after(control);
    canvas.setPlaying = enabled => {
      playing = enabled;
      cancelAnimationFrame(request);
      last = 0;
      control.textContent = playing ? "Pause demonstration" : "Play demonstration";
      if (playing) {
        pauseCardFrames(canvas);
        document.querySelectorAll("article video").forEach(video=>video.pause());
        if (frame !== -1) request = requestAnimationFrame(draw);
      }
    };
    control.onclick = () => canvas.setPlaying(!playing);
  }
  canvas.restartLoop = () => { elapsed = last = 0; };
  function draw(now) {
    if (!canvas.isConnected) return;
    if ((card ? playing : timer && !reduced.matches) && last) elapsed += Math.min(now-last, 200);
    last = now;
    const next = Math.floor((elapsed % duration) * 40 / duration);
    if (frame !== next) {
      frame = next;
      context.drawImage(image, (frame%5)*384, Math.floor(frame/5)*240, 384,240,0,0,384,240);
      canvas.dataset.frame = String(frame);
      if (alternatingSides[name]) displaySide(card || canvas.closest("#demo"), name);
    }
    if (!card || playing) request = requestAnimationFrame(draw);
  }
  image.onload = () => { image.onload = null; draw(performance.now()); };
  image.onerror = () => {
    label.textContent = "Demonstration unavailable · check your connection";
    control?.remove();
    canvas.remove();
  };
  if (!preparedImage) image.src = instructorSheet(name);
  else if (image.complete) {
    if (image.naturalWidth) image.onload();
    else image.src = instructorSheet(name);
  }
}

function exerciseMedia(name, inGuide = false, collapsed = false) {
  const fallback =
    "<div><small>Schematic · realistic video unavailable</small>" +
    illustration(name) +
    "</div>";
  if (!available(name)) {
    if (!reviewing && library[name]?.review === "pending")
      return (
        "<div><small>Schematic · AI previews off</small>" +
        illustration(name) +
        (inGuide
          ? '<button onclick="enableInstructor()">Use illustrated instructor</button>'
          : "") +
        "</div>"
      );
    return fallback;
  }
  if (!inGuide && useInstructorFrames(name))
    return `<div><small>Illustrated study · technique unverified</small><span data-frames="${esc(name)}"></span></div>`;
  if (inGuide && useInstructorFrames(name))
    return '<div><small></small><span data-frames></span></div>';
  const clip = library[name],
    label = esc(clip.description);
  const study = reviewing && illustrated
    ? studies[name] : null;
  const backup = reviewing && studies[name];
  const error = backup ? `onerror="${inGuide ? "guidedBackup" : "cardBackup"}(this, '${esc(name)}')"` :
    'onerror="this.hidden=true;if(this.nextElementSibling)this.nextElementSibling.hidden=false"';
  const ready = "if(this.nextElementSibling)this.nextElementSibling.hidden=true";
  const preview = study
    ? "<small>Illustrated study · technique unverified</small>"
    : approvedClip(name)
    ? ""
    : "<small>AI preview · technique unverified</small>";
  const backupName = inGuide && backup ? `data-backup="${esc(name)}"` : "";
  const playback = inGuide
    ? 'preload="auto" disablepictureinpicture webkit-playsinline'
    : `controls preload="${collapsed ? "none" : "metadata"}"`;
  const media =
    !study && clip.seconds === 0
      ? `<img class="pose study" alt="${label}" loading="lazy" src="${clip.file}" onload="${ready}" ${error}>`
      : `<video class="pose study" ${playback} playsinline muted loop aria-label="${label}" src="${study || clip.file}" ${backupName} onloadeddata="${ready}" ${error}></video>`;
  return (
    "<div>" +
    preview +
    media +
    (backup ? "" : fallback.replace("<div>", "<div hidden>")) +
    "</div>"
  );
}
document.addEventListener(
  "play",
  (e) => {
    if (e.target.tagName === "VIDEO") {
      pauseCardFrames();
      document.querySelectorAll("video").forEach((v) => {
        if (v !== e.target) v.pause();
      });
    }
  },
  true,
);
function initMedia() {
  const files = Object.keys(library)
    .filter(available)
    .map((k) => reviewing && illustrated ? studies[k] : library[k].file);
  document.querySelector("#styleChoice").hidden = !reviewing;
  document.querySelector("#illustratedSwitch").checked = illustrated;
  const panel = document.querySelector("#downloads");
  panel.hidden = !files.length || document.documentElement.hasAttribute("data-bundled");
  document.querySelector("#review").hidden = !reviewing;
  document.querySelector("#previewSwitch").checked = reviewing;
  if (!files.length) return;
  const status = panel.querySelector("output");
  status.textContent = "";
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
