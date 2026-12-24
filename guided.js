const poses = {
  "Push-ups": [
    "20,70 40,52 75,58 105,72",
    "40,52 38,78 26,94",
    "75,58 105,72 125,94",
    "40,52 40,94",
  ],
  "Shoulder taps": [
    "25,48 45,55 80,62 120,90",
    "45,55 45,94",
    "45,55 63,75 45,55",
  ],
  "Prone Y-T raises": [
    "30,82 52,85 90,86 125,90",
    "52,85 32,65 15,48",
    "52,85 55,58 72,45",
  ],
  "Wall push-ups": ["55,30 70,48 90,70 110,94", "70,48 40,58 20,45"],
  "Forearm plank": ["20,65 42,68 80,72 120,94", "42,68 42,94 20,94"],
  "Dead bugs": [
    "20,88 48,88 80,88",
    "48,88 30,42",
    "80,88 80,48 110,48",
    "80,88 125,65",
  ],
  "Bird dogs": [
    "28,45 48,57 85,57",
    "48,57 48,94",
    "85,57 85,94 105,94",
    "48,57 12,57",
    "85,57 130,57",
  ],
  "Glute bridges": ["20,90 42,88 80,55 105,65 125,94", "42,88 75,94"],
  "Side plank": [
    "20,42 42,55 80,72 120,94",
    "42,55 42,94 20,94",
    "42,55 65,25",
  ],
  "Heel taps": ["25,85 48,88 80,88 105,58 125,94", "48,88 100,94"],
  "Bodyweight squats": ["65,25 65,42 85,65 55,68 65,94", "65,42 40,48 20,48"],
  "Reverse lunges": [
    "65,20 65,38 65,65",
    "65,65 95,65 95,94",
    "65,65 35,94 15,94",
    "65,38 50,62",
  ],
  "Calf raises": [
    "65,18 65,35 65,65 65,88 80,94",
    "65,35 48,60",
    "65,35 82,60",
  ],
  "Wall sit": ["30,25 30,42 30,65 75,65 75,94", "30,42 65,55"],
  "High-knee march": [
    "65,18 65,35 65,65",
    "65,65 65,94",
    "65,65 100,60 100,82",
    "65,35 42,52 52,65",
    "65,35 88,50 100,40",
  ],
  "Step jacks": [
    "65,18 65,35 65,65",
    "65,65 45,94",
    "65,65 105,94",
    "65,35 30,8",
    "65,35 100,8",
  ],
  "Shadow boxing": [
    "65,20 65,38 65,65",
    "65,65 45,94",
    "65,65 90,94",
    "65,38 100,35 130,30",
    "65,38 45,50 58,25",
  ],
  "Slow mountain climbers": [
    "20,40 42,52 80,60",
    "42,52 42,94",
    "80,60 120,94",
    "80,60 55,77 80,94",
  ],
  "Standing cross-body crunches": [
    "65,18 65,35 65,65",
    "65,65 65,94",
    "65,65 95,48 110,72",
    "65,35 40,25 90,48",
  ],
  "Step-back burpees": [
    "25,45 45,55 80,60 125,94",
    "45,55 45,94",
    "80,60 65,80 90,94",
  ],
  "Easy walking": [
    "65,18 65,35 65,65",
    "65,65 45,94",
    "65,65 90,94",
    "65,35 45,55",
    "65,35 85,50",
  ],
  "Cat-cow": ["25,55 45,60 65,43 90,60", "45,60 45,94", "90,60 90,94 115,94"],
  "Hip flexor stretch": [
    "65,20 65,38 65,65",
    "65,65 100,65 100,94",
    "65,65 35,94 15,94",
    "65,38 85,60",
  ],
  "Hamstring stretch": [
    "45,35 55,50 65,85 125,94",
    "65,85 40,65 20,94",
    "55,50 95,75 115,90",
  ],
  "Thoracic rotations": [
    "25,85 45,85 80,85 100,60 120,85",
    "45,85 45,45 70,25",
  ],
  "Shoulder mobility": [
    "65,20 65,38 65,65 65,94",
    "65,38 25,15",
    "65,38 105,15",
  ],
  "Deep breathing": ["20,90 45,90 80,90 105,55 125,94", "45,90 65,75 80,90"],
};
const cues = {
  "Push-ups": "Keep your trunk straight; use a wall if needed.",
  "Shoulder taps": "Keep hips steady; alternate hands.",
  "Prone Y-T raises": "Lift arms gently without arching your back.",
  "Wall push-ups": "Lean toward the wall with a straight body.",
  "Forearm plank": "Keep hips level and breathe.",
  "Dead bugs": "Extend opposite limbs without arching your back.",
  "Bird dogs": "Extend opposite arm and leg; keep hips level.",
  "Glute bridges": "Squeeze glutes to lift hips.",
  "Side plank": "Use bent knees if needed.",
  "Heel taps": "Reach gently toward alternating heels.",
  "Bodyweight squats": "Keep heels down; use a pain-free depth.",
  "Reverse lunges": "Step back slowly; substitute shallow squats if needed.",
  "Calf raises": "Lift and lower heels slowly.",
  "Wall sit": "Use a comfortable knee angle.",
  "High-knee march": "Alternate knees without jumping.",
  "Step jacks": "Step sideways, no jumping.",
  "Shadow boxing": "Punch gently without locking elbows.",
  "Slow mountain climbers": "Alternate knees slowly.",
  "Standing cross-body crunches":
    "Bring opposite elbow and knee toward each other.",
  "Step-back burpees": "Step back and forward; no jump or push-up.",
  "Easy walking": "Keep a relaxed pace.",
  "Cat-cow": "Alternate gentle spinal rounding and extension.",
  "Hip flexor stretch": "Shift hips forward gently.",
  "Hamstring stretch": "Lean forward without bouncing.",
  "Thoracic rotations": "Rotate upper back gently.",
  "Shoulder mobility": "Make slow comfortable arm circles.",
  "Deep breathing": "Breathe slowly and comfortably.",
};
function illustration(n) {
  let p = poses[n];
  if (!p) return "";
  let [x, y] = p[0].split(" ")[0].split(",").map(Number);
  return (
    '<svg class="pose" viewBox="0 0 150 110" role="img" aria-label="' +
    esc(n) +
    ' schematic"><path d="M8 96H142" stroke="#52614b"/>' +
    (["Wall sit", "Wall push-ups"].includes(n)
      ? '<path d="M20 10V96" stroke="#879779" stroke-width="3"/>'
      : "") +
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="9" fill="#c8d8ad"/>' +
    p
      .map(
        (v, i) =>
          '<polyline points="' +
          (i === 0 ? v.split(" ").slice(1).join(" ") : v) +
          '" fill="none" stroke="#c8d8ad" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
      )
      .join("") +
    "</svg>"
  );
}
let guided = false;
const PREP_SECONDS = MissionScheduler.prepSeconds;
function hasLeadIn() {
  return guided && MissionScheduler.leadIn(steps,idx);
}
function preparing() {
  return hasLeadIn() && remaining > 0 && remaining <= PREP_SECONDS;
}

// Only request playback on a timer transition or a new demonstration.
// A manual pause must survive clock repaints and the move from prep to work.
function syncPlayback(el) {
  const video = el.querySelector("video");
  if (!video) return;
  if (!timer) {
    if (!video.paused) video.pause();
    video.dataset.running = "no";
    return;
  }
  if (video.dataset.running === "yes") return;
  video.dataset.running = "yes";
  if (
    video.dataset.manual ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  // A stalled request can leave a blank player without firing an error.
  if (video.dataset.backup && video.readyState < 2) {
    clearTimeout(video.loadWatch);
    video.loadWatch = setTimeout(() => {
      if (video.isConnected && timer && !video.dataset.manual && video.readyState < 2)
        guidedBackup(video, video.dataset.backup);
    }, 2500);
  }
  video.muted = true;
  video.play().catch(() => {
    if (video.isConnected && timer && video.paused && !video.dataset.manual &&
        video.dataset.backup) guidedBackup(video, video.dataset.backup);
  });
}
function guideStart() {
  pauseCardFrames();
  rememberInstructor();
  document.querySelectorAll("main video").forEach((v) => v.pause());
  guided = true;
  document.querySelector("main").inert = true;
  start();
  guidePaint();
  document.querySelector("#guided button").focus();
}
function guideClose() {
  pause();
  guided = false;
  document.getElementById("guided")?.remove();
  document.querySelector("main").inert = false;
  const isCustom = !!customSession;
  if (isCustom) clearCustomSession();
  render();
  if (isCustom) document.querySelector(".customRoutines button, .customProgress button, nav [aria-current=page]")?.focus();
  else document.querySelector("#guideStart")?.focus();
}
function guidePaint() {
  if (!guided) return;
  let el = document.getElementById("guided");
  if (!el) {
    el = document.createElement("div");
    el.id = "guided";
    el.className = "guided";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", "Guided workout");
    document.body.append(el);
  }
  const total = customSession ? customDuration(customSession.routine) : 900;
  const prep = preparing();
  const step = prep
    ? "Get ready · " + steps[idx + 1][3]
    : steps[idx]?.[0] || "Session summary";
  const n = steps[prep ? idx + 1 : idx]?.[3];
  const log = steps
      .slice(0, idx + 1)
      .reverse()
      .find((s) => s[2]),
    k = log?.[2];
  const screen = prep ? "prep-" + idx : String(idx);
  if (el.dataset.step !== screen) {
    const continuing = el.dataset.step === "prep-" + (idx - 1) && !prep;
    const skipLabel = prep
      ? "Skip prep"
      : steps[idx]?.[0] === "Rest"
        ? "Skip rest"
        : customSession ? (step === "Warm-up" ? "Skip warm-up" : "Skip step") :
          document.getElementById("skip").textContent;
    el.dataset.step = screen;
    if (!continuing) {
      el.innerHTML =
        '<div id="guideControls"></div><div id="demo"></div><div id="guideDetails"></div>';
      const demo = el.querySelector("#demo");
      const prepared = el.preparedDemo;
      el.preparedDemo = null;
      if (n) {
        const content = exerciseMedia(n, true);
        if (timedSides[n] || alternatingSides[n])
          demo.innerHTML = '<div class="sideCue" ' + (timedSides[n] ? 'role="status"' : '') + '></div>';
        // Move the buffered element itself. Recreating it can restart loading on iOS.
        if (prepared?.content === content && !prepared.node.querySelector("video")?.error)
          demo.append(...prepared.node.childNodes);
        else demo.insertAdjacentHTML("beforeend", content);
        const frames = demo.querySelector("[data-frames]");
        if (frames) guidedBackup(frames, n, prepared?.name === n ? prepared.image : null);
        demo.insertAdjacentHTML("beforeend", "<p>" + esc(cues[n]) + "</p>");
      } else {
        demo.innerHTML = idx === steps.length ? sessionSummary() : scene(idx === 0 ? 7 : 6);
        const nextName = steps[idx+1]?.[3];
        if (hasLeadIn() && useInstructorFrames(nextName)) {
          const image = new Image();
          image.src = instructorSheet(nextName);
          el.preparedDemo = {image, name: nextName};
        } else if (hasLeadIn()) {
          const node = document.createElement("div");
          const content = exerciseMedia(steps[idx + 1][3], true);
          node.innerHTML = content;
          const nextVideo = node.querySelector("video");
          if (nextVideo) {
            nextVideo.muted = true;
            nextVideo.load();
            el.preparedDemo = {node, content};
          }
        }
      }
      const video = demo.querySelector("video");
      if (video) {
        video.onpause = () => {
          if (timer && video.paused) video.dataset.manual = "yes";
        };
        video.onplay = () => {
          delete video.dataset.manual;
        };
      }
    }
    if (continuing && alternatingSides[n]) el.querySelector("#demo canvas")?.restartLoop?.();
    const clip = el.querySelector("#demo video");
    if (clip && alternatingSides[n]) {
      if (continuing && clip.src.includes("/illustrated/") && !clip.dataset.manual) clip.currentTime = 0;
      clip.ontimeupdate = () => displaySide(el.querySelector("#demo"), n);
    }
    el.scrollTop = 0;
    const target = n ? (customSession ?
      steps[prep ? idx+1 : idx][1] + " sec" + (alternatingSides[n] ? " · alternate sides" : "") :
      targetText(n, plan[day].find(([name]) => name === n)[1])) : "";
    const next = steps[idx+1];
    const status = prep ? "Get ready" : customSession ? "Custom workout" : step.startsWith("Round ") && n ? step.split(" · ")[0]+" of 2" : days[day];
    el.querySelector("#guideControls").innerHTML = `
      <div class="row"><button aria-label="Exit / pause" onclick="requestExit()">×</button>
      <b>${esc(customSession ? workoutTitle() : "Week "+week)} · ${Math.min(idx+1,steps.length)} of ${steps.length}</b>
      <button aria-label="Voice guidance" aria-pressed="${voiceEnabled}" onclick="toggleVoice(!voiceEnabled);this.setAttribute('aria-pressed',voiceEnabled);this.textContent=voiceEnabled?'Voice on':'Voice off'">${voiceEnabled?'Voice on':'Voice off'}</button></div>
      <progress aria-label="Session progress" max="${total}"></progress>
      <small>${status}${n?' · '+target:''}</small><h2 aria-live="polite">${esc(n || step)}</h2>`;
    el.querySelector("#guideDetails").innerHTML =
      (idx<steps.length ? `<div class="playback">
      <button id="playPause" onclick="timer?pause():start()"></button>
      <div class="clock" id="gclock"></div>
      <button onclick="skipStep()">${skipLabel}</button></div>
      <p id="upNext">${prep ? "Starting" : "Up next"} · ${esc(next?.[3] || next?.[0] || "Finish")}</p>` : '<div hidden id="gclock"></div>') +
      (k && (timedSides[log[3]] || alternatingSides[log[3]])
        ? sideFields(log[3], k)
        : k ? "<label>" +
          esc(log[3]) +
          " · " +
          (day === 6 ? "actual" : "round " + (+k[2] + 1) + " reps / seconds") +
          ' <input id="quick" inputmode="decimal" value="' +
          esc(record().results[k]) +
          '"></label>'
        : "") +
      (idx >= steps.length
        ? finishActions()
        : "");
    if (idx === steps.length) {
      const title = el.querySelector("h2");
      title.tabIndex = -1;
      title.focus({preventScroll:true});
    }
    if (el.querySelector("#quick")) el.querySelector("#quick").oninput = (e) => put(k, e.target.value);
  }
  const phase = sidePhase();
  const displayed = phase?.seconds ?? remaining;
  if (timedSides[n] || alternatingSides[n])
    displaySide(el.querySelector("#demo"), n, phase?.side || "Right");
  if (phase) {
    const next = steps[idx+1];
    const text = phase.side === "Right" ? "Up next · Switch to left" :
      "Up next · " + (next?.[3] || next?.[0] || "Finish");
    const upcoming = el.querySelector("#upNext");
    if (upcoming.textContent !== text) upcoming.textContent = text;
  }
  const control=el.querySelector("#playPause");
  if(control) {
    const action=timer?"Pause":"Resume";
    if(control.textContent!==action)control.textContent=action;
    const duration=phase?.duration ?? steps[idx][1];
    el.querySelector("#gclock").style.setProperty("--elapsed", 360*Math.max(0,1-displayed/(prep?PREP_SECONDS:duration))+"deg");
  }
  el.querySelector("progress").value=total-steps.slice(idx+1).reduce((sum,s)=>sum+s[1],0)-remaining;
  syncPlayback(el);
  el.querySelector("#gclock").textContent =
    String(Math.floor(displayed / 60)).padStart(2, "0") +
    ":" +
    String(displayed % 60).padStart(2, "0");
}
function toggleExercise(button) {
  const body=button.nextElementSibling;
  body.hidden=!body.hidden;
  button.setAttribute("aria-expanded",String(!body.hidden));
  if (body.hidden) {
    body.querySelector("video")?.pause();
    body.querySelector("canvas")?.setPlaying?.(false);
  } else {
    rememberInstructor();
    const video = body.querySelector('video[preload="none"]');
    if (video) {
      video.preload = "metadata";
      video.load();
    }
    openCardFrames(body);
  }
}
