const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ],
  focus = [
    "Upper body",
    "Core & stability",
    "Lower body",
    "Conditioning",
    "Full body",
    "Military endurance",
    "Recovery",
  ];
const plan = [
  [
    ["Push-ups", "6–10 reps"],
    ["Shoulder taps", "10 total"],
    ["Prone Y-T raises", "8 total"],
    ["Wall push-ups", "10 reps"],
    ["Forearm plank", "20 sec"],
  ],
  [
    ["Dead bugs", "8/side"],
    ["Bird dogs", "8/side"],
    ["Glute bridges", "12 reps"],
    ["Side plank", "15 sec/side"],
    ["Heel taps", "16 total"],
  ],
  [
    ["Bodyweight squats", "12 reps"],
    ["Reverse lunges", "6/leg"],
    ["Glute bridges", "15 reps"],
    ["Calf raises", "15 reps"],
    ["Wall sit", "20 sec"],
  ],
  [
    ["High-knee march", "30 sec"],
    ["Step jacks", "30 sec"],
    ["Shadow boxing", "30 sec"],
    ["Slow mountain climbers", "20 sec"],
    ["Standing cross-body crunches", "30 sec"],
  ],
  [
    ["Push-ups", "8 reps"],
    ["Bodyweight squats", "12 reps"],
    ["Bird dogs", "6/side"],
    ["Glute bridges", "12 reps"],
    ["Forearm plank", "25 sec"],
  ],
  [
    ["Step-back burpees", "5 reps"],
    ["Push-ups", "8 reps"],
    ["Bodyweight squats", "15 reps"],
    ["High-knee march", "30 sec"],
    ["Forearm plank", "30 sec"],
  ],
  [
    ["Easy walking", "3 min"],
    ["Cat-cow", "2 min"],
    ["Hip flexor stretch", "1 min/side"],
    ["Hamstring stretch", "1 min/side"],
    ["Thoracic rotations", "1 min/side"],
    ["Shoulder mobility", "2 min"],
    ["Deep breathing", "2 min"],
  ],
];
const key = MissionHistory.key;
const validResult = MissionHistory.validResult;
let historyNamespace = key;
const historyStore = MissionHistory.create(() => ({
  getItem: () => localStorage.getItem(historyNamespace),
  setItem: (_, value) => localStorage.setItem(historyNamespace, value),
}), (d, i) => {
  const name = plan[d][i]?.[0];
  return Boolean(timedSides[name] || alternatingSides[name]);
});
const parseHistory = historyStore.parse;
let data = {}, blocked = false, voiceEnabled = false;
try {
  data = historyStore.read();
} catch {
  blocked = true;
  alert(
    "History unreadable. Changes are temporary until you restore a backup.",
  );
}
try {
  voiceEnabled = localStorage.getItem("mission15-voice") === "true";
} catch {}
function total(a, b) {
  return [a, b].every(validResult) ? +a + +b : null;
}
let pausedMs = 0,
  lastCountdown = -1;
let week = 1,
  day = (new Date().getDay() + 6) % 7,
  tab = "today",
  timer = null,
  end = 0,
  remaining = 0,
  idx = 0,
  steps = [];
let accountsReady = !document.getElementById("accountButton");
const app = document.getElementById("app");
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function save(next = data) {
  if (blocked && next === data) return false;
  try {
    historyStore.write(next);
    window.dispatchEvent(new Event("mission-saved"));
    return true;
  } catch {
    alert("Storage unavailable. Export your backup.");
    return false;
  }
}
function record() {
  return (data[week + "-" + day] ??= { results: {}, done: false });
}
function put(k, v) {
  record().results[k] = v;
  save();
}
function targetText(name, target) {
  if (!alternatingSides[name]) return target;
  if (target.endsWith("sec")) return target + " · alternate sides";
  const each = parseInt(target, 10) / (target.endsWith("total") ? 2 : 1);
  return (each * 2) + " total · " + each + " each side";
}

function sideFields(name, slot) {
  const r = record();
  const pair = r.sides?.[slot] || {};
  const seconds = timedSides[name] || plan[day][Number(slot[0])][1].endsWith("sec");
  const unit = seconds ? "sec" : "reps";
  const title = name + (day === 6 ? "" : " · Round " + (+slot[2] + 1));
  const legacy = r.results[slot];
  return `<fieldset class="sideLog"><legend>${title} · ${unit}</legend>
    <div>${["Right", "Left"].map(side =>
      `<label>${side}<input type="number" min="0" step="${seconds ? "0.5" : "1"}"
        aria-label="${title} ${side} ${unit}" inputmode="${seconds ? "decimal" : "numeric"}"
        value="${esc(pair[side])}" oninput="logSide('${slot}','${side}',this)"></label>`
    ).join("")}</div>
    ${legacy != null && legacy !== "" ? "<small>Earlier entry · " + esc(legacy) + "</small>" : ""}
  </fieldset>`;
}
function logSide(slot, side, input) {
  if (!input.validity.valid || (input.value && !validResult(input.value))) return;
  const logs = record().sides ??= {};
  const pair = logs[slot] ??= {};
  if (input.value) pair[side] = input.value;
  else delete pair[side];
  if (!Object.keys(pair).length) delete logs[slot];
  save();
}
function sideProgress() {
  let pairs = 0, partial = 0;
  for (const r of Object.values(data)) {
    for (const pair of Object.values(r.sides || {})) {
      if (pair.Left != null && pair.Right != null) pairs++;
      else if (Object.keys(pair).length) partial++;
    }
  }
  return `<section><h2>Side tracking</h2><p>Both sides logged · ${pairs} rounds</p>
    <p>One side logged · ${partial} rounds</p></section>`;
}

// Keep the original step and log IDs. Use milliseconds for odd-length intervals.
let timeLeftMs = 0;
function sidePhase() {
  const step = steps[idx];
  const name = step?.[3];
  if (!timedSides[name]) return null;
  const half = step[1] * 500;
  const right = timeLeftMs > half;
  return {side: right ? "Right" : "Left", duration: half / 1000,
          seconds: Math.ceil((timeLeftMs - (right ? half : 0)) / 1000)};
}
function phaseTitle() {
  const phase = sidePhase();
  const title = steps[idx]?.[0] || "Session complete";
  return phase ? title + " · " + sideText(steps[idx][3], phase.side) : title;
}

function view(t) {
  if (t !== tab) pause();
  tab = t;
  window.scrollTo(0, 0);
  render();
}
function choose(w, d) {
  if (window.speechSynthesis) speechSynthesis.cancel();
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  steps = [];
  idx = 0;
  week = +w;
  day = +d;
  view("today");
}
function scene(i) {
  return `<div aria-hidden="true" class="scene" style="background-position:${i%2 ? 99.7 : 0.3}% ${0.15+Math.floor(i/2)*33.23}%"></div>`;
}
function workoutHeader(){
  const work=30+5*Math.floor((week-1)/2);
  return `<div class="row week">
    <select aria-label="Week" onchange="choose(this.value,day)">
      ${Array.from({length:8}).map((_,i)=>`<option ${week===i+1?"selected":""} value="${i+1}">Week ${i+1}</option>`).join("")}
    </select>
    <span>${days.filter((_,i)=>data[week+"-"+i]?.done).length} of 7 complete</span>
    </div>
    <div class="days">${days.map((d,i)=>`<button aria-label="${d}" aria-pressed="${i===day}" onclick="choose(week,${i})">${d.slice(0,3)}<i>${data[week+"-"+i]?.done?"✓":""}</i></button>`).join("")}</div>
    <section class="hero">${scene(day)}
    <div class="intro">
    <small>${days[day]} · 15 min</small>
    <h2>${focus[day]}</h2>
    <p>${day===6?"7 movements · Gentle recovery":`2 rounds · ${work}s work · ${60-work}s rest`}</p>
    <button class="primary" id="guideStart" onclick="guideStart()">${steps[idx]?"Resume":"Start"} guided workout</button>
    ${!reviewing ? '<button class="instructorChoice" onclick="enableInstructor()">Use illustrated instructor</button><small>AI preview · technique unverified</small>' : ""}
    <div class="timer"><p id="timerWarning" hidden>Timer recovery unavailable on this device.</p>
      <div id="phase" aria-live="polite">Manual timer</div><div class="clock" id="clock">15:00</div>
      <div class="flex"><button aria-label="Start / resume" onclick="start()">Start timer</button><button onclick="pause()">Pause</button><button id="skip" hidden onclick="skipStep()"></button><button onclick="reset()">Reset</button></div>
    </div></div></section>
    <div class="row heading"><h2>Exercises</h2><button class="text" onclick="document.querySelector('dialog').showModal()">${reviewing?"AI previews on":"Video settings"} ›</button></div>`;
}
function render() {
  document.querySelector("#speech").checked=voiceEnabled;
  document.querySelectorAll("nav button").forEach((b,i)=>b.setAttribute("aria-current",["today","program","progress"][i]===tab?"page":"false"));
  app.dataset.tab=tab;
  if (tab === "today") {
    let r = record();
    app.innerHTML =
      workoutHeader() +
      plan[day]
        .map(
          ([n, t], i) =>
            `<article>
            <button class="exercise" aria-expanded="false" aria-controls="exercise-${i}" onclick="toggleExercise(this)">
            <span class="thumb">${String(i+1).padStart(2,"0")}</span>
            <span>${n}<small>${targetText(n,t)}</small></span><span class="arrow">⌄</span></button>
            <div class="body" id="exercise-${i}" hidden>
            ${timedSides[n] || alternatingSides[n] ? '<div class="sideCue"></div><button class="changeSide" type="button">Switch sides</button>' : ""}
            ${exerciseMedia(n)}<p>${esc(cues[n])}</p>
            <div class=flex>${Array.from({ length: day === 6 ? 1 : 2 }, (_, j) => timedSides[n] || alternatingSides[n] ? sideFields(n, i+"-"+j) : `<label>Round ${j + 1} <input aria-label="${n} round ${j + 1} actual" placeholder="Actual" value="${esc(r.results[i + "-" + j])}" onchange="put('${i}-${j}',this.value)"></label>`).join("")}</div></div></article>`,
        )
        .join("") +
      `<section><h2>Session check-in</h2><label>Effort (1–10) <input type=number min=1 max=10 value="${esc(r.effort)}" onchange="if(this.validity.valid){record().effort=this.value;save()}else{this.reportValidity();this.value=record().effort??''}"></label><label><input type=checkbox ${r.done ? "checked" : ""} onchange="record().done=this.checked;save();render()"> Mission complete</label><p>Stop at the target or end of work interval. Keep movement pain-free.</p></section>`;

    app.querySelectorAll("article .body").forEach((body,i) => {
      if (body.querySelector(".sideCue")) bindPreviewSides(body,plan[day][i][0]);
    });
    if (steps.length) paint();
    else if (accountsReady) offerRecovery();
  } else if (tab === "program") {
    app.innerHTML =
      "<h2>Your program</h2><p>8 weeks · 56 sessions</p>" +
      Array.from({ length: 8 }, (_, i) =>
        `<div class="weekGrid"><h3>Week ${i+1}</h3>${days.map((d,j)=>`
        <button onclick="choose(${i+1},${j})">${scene(j)}<small>${d} ${data[i+1+"-"+j]?.done?"✓":""}</small>${focus[j]}</button>`).join("")}</div>`
      ).join("");
  } else {
    let count = Object.values(data).filter((x) => x.done).length;
    app.innerHTML = `<h2>Your progress</h2><section class="totals"><h2>${count} / 56 missions complete</h2><progress max=56 value=${count}></progress>${Array.from(
      { length: 8 },
      (_, i) => {
        let n = days.filter((_, j) => data[i + 1 + "-" + j]?.done).length;
        return `<p>Week ${i + 1} · ${n}/7 <progress max=7 value=${n}></progress></p>`;
      },
    ).join(
      "",
    )}</section><section><h2>Push-up progress</h2><p>Monday total actual reps, both rounds</p>${Array.from(
      { length: 8 },
      (_, i) => {
        let r = data[i + 1 + "-0"]?.results || {},
          a = r["0-0"],
          b = r["0-1"];
        return `<p>Week ${i + 1}: ${total(a, b) ?? "Not logged"}</p>`;
      },
    ).join(
      "",
    )}</section><section><button onclick="backup()">Export JSON backup</button><label>Import missing sessions <input type=file accept=".json" onchange="importMissing(this.files[0]);this.value=''"></label><p>Existing sessions stay here. Review conflicts before moving devices.</p><label>Restore backup (replace all) <input type=file accept=".json" onchange="restore(this.files[0])"></label><p>Data stays in this browser. Export regularly; clearing browser data can erase it.</p></section>`;
    app.insertAdjacentHTML("beforeend",sideProgress());
    showMetrics();
    showRecords();
  }
}
// One local, versioned timer per history namespace. Never sync a running clock.
function checkpointKey() {
  return historyNamespace + "-timer-v1";
}
function discardTimer() {
  try { localStorage.removeItem(checkpointKey()); } catch {}
  document.getElementById("recovery")?.remove();
}
let lastWrite = "";
function checkpoint(force = false) {
  if (!steps.length) return;
  if (!steps[idx]) return discardTimer();
  const ms = timer ? timeLeftMs : pausedMs || remaining * 1000;
  if (ms <= 0) return;
  const stamp = [historyNamespace, week, day, idx, remaining].join("/");
  if (!force && stamp === lastWrite) return;
  try {
    localStorage.setItem(checkpointKey(), JSON.stringify({week, day, idx, ms, guided}));
    lastWrite = stamp;
  } catch {
    // Storage failure must not break playback or history.
    document.getElementById("timerWarning")?.removeAttribute("hidden");
  }
}
function offerRecovery() {
  if (steps.length || tab !== "today" || document.getElementById("recovery")) return;
  let saved;
  try { saved = JSON.parse(localStorage.getItem(checkpointKey())); } catch { return; }
  if (!saved) return;
  const {week:w, day:d, idx:i, ms, guided:wasGuided} = saved;
  if (![w,d,i,ms].every(Number.isSafeInteger) || w<1 || w>8 || d<0 || d>6 ||
      typeof wasGuided !== "boolean") return discardTimer();
  const step = scheduleFor(w,d)[i];
  if (!step || ms<=0 || ms>step[1]*1000) return discardTimer();
  const card = document.createElement("section");
  card.id = "recovery";
  card.innerHTML = '<h2>Workout paused</h2><p></p><button>Open paused workout</button> <button>Discard timer</button>';
  card.querySelector("p").textContent = "Week " + w + " · " + days[d] + " · " + step[0] + " · " + Math.ceil(ms/1000) + "s left";
  const [open, discard] = card.querySelectorAll("button");
  discard.onclick = discardTimer;
  open.onclick = () => {
    choose(w,d);
    build();
    idx = i;
    pausedMs = timeLeftMs = ms;
    remaining = Math.ceil(ms/1000);
    lastCountdown = -1;
    document.getElementById("recovery")?.remove();
    guided = wasGuided;
    if (guided) rememberInstructor();
    document.querySelector("main").inert = guided;
    paint();
    document.querySelector(guided ? "#playPause" : ".timer [aria-label]").focus();
  };
  app.prepend(card);
}

function build() {
  steps = scheduleFor(week,day);
}
function scheduleFor(week,day) {
  const steps = [];
  if (day === 6) {
    plan[6].forEach(([n], i) =>
      steps.push([n, i === 0 ? 180 : 120, i + "-0", n]),
    );
    return steps;
  }
  let work = 30 + 5 * Math.floor((week - 1) / 2);
  steps.push(["Warm-up", 120]);
  for (let r = 0; r < 2; r++) {
    plan[day].forEach(([n, t], i) => {
      steps.push(
        ["Round " + (r + 1) + " · " + n + " · " + targetText(n,t), work, i + "-" + r, n],
        ["Rest", 60 - work],
      );
    });
    if (!r) steps.push(["Round recovery", 60]);
  }
  steps.push(["Cool-down", 120]);
  return steps;
}
function paint() {
  let c = document.getElementById("clock"),
    p = document.getElementById("phase");
  if (!c) return;
  const displayed = sidePhase()?.seconds ?? remaining;
  c.textContent =
    String(Math.floor(displayed / 60)).padStart(2, "0") +
    ":" +
    String(displayed % 60).padStart(2, "0");
  const manual = p.closest(".timer");
  manual.classList.add("active");
  manual.querySelector("[aria-label]").hidden=!!timer;
  manual.querySelector("[aria-label]").textContent=steps[idx]?"Resume":"Restart";
  manual.querySelector('[onclick="pause()"]').hidden=!timer;
  document.querySelector("#guideStart").textContent=steps[idx]?"Open guided workout":"Start guided workout";
  if (p.textContent !== phaseTitle()) p.textContent = phaseTitle();
  const skip = document.getElementById("skip");
  skip.hidden = idx >= steps.length;
  const label = steps[idx]?.[0] === "Warm-up" ? "Skip warm-up" : "Skip step";
  if (skip.textContent !== label) skip.textContent = label;
  guidePaint();
}
function tick(silent = false) {
  if (!timer) return;
  const now = Date.now();
  const previousSide = sidePhase()?.side;
  let previous = idx;
  while (idx < steps.length && now >= end) {
    idx++;
    if (idx < steps.length) end += steps[idx][1] * 1000;
  }
  if (idx >= steps.length) {
    clearInterval(timer);
    timer = null;
    remaining = 0;
  } else remaining = Math.ceil((end - now) / 1000);
  timeLeftMs = Math.max(0, end - now);
  checkpoint();
  paint();
  if (silent) return;
  if (previous !== idx) speak(phaseTitle());
  else if (previousSide === "Right" && sidePhase()?.side === "Left")
    speak("Switch sides. " + sideText(steps[idx][3], "Left"));
  if (timer && remaining === 5 && lastCountdown !== idx) {
    lastCountdown = idx;
    speak(preparing() ? "Get ready. " + steps[idx + 1][3] : "Five seconds");
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
  else if (timer) tick();
});
window.addEventListener("pagehide", pause);
function start() {
  document.getElementById("recovery")?.remove();
  if (timer) return;
  if (!steps.length || idx >= steps.length) {
    build();
    lastCountdown = -1;
    pausedMs = 0;
    idx = 0;
    remaining = steps[0][1];
  }
  timeLeftMs = pausedMs || remaining * 1000;
  end = Date.now() + timeLeftMs;
  pausedMs = 0;
  timer = setInterval(tick, 200);
  checkpoint(true);
  paint();
  speak(preparing() ? "Get ready. " + steps[idx + 1][3] : phaseTitle());
}
function skipStep() {
  if (!steps[idx]) return;
  // Keep a short preview when skipping the rest of a lead-in interval.
  if (hasLeadIn() && remaining > PREP_SECONDS) {
    if (timer) {
      end = Math.min(end, Date.now() + PREP_SECONDS * 1000);
      tick();
    } else {
      remaining = PREP_SECONDS;
      pausedMs = timeLeftMs = remaining * 1000;
      checkpoint(true);
      paint();
    }
    return;
  }
  document.querySelector("#guided video")?.pause();
  pausedMs = 0;
  if (timer) {
    // Expire the visible interval once. If already overdue, catch up normally.
    end = Math.min(end, Date.now());
    tick();
  } else {
    idx++;
    remaining = steps[idx]?.[1] ?? 0;
    timeLeftMs = remaining * 1000;
    checkpoint(true);
    paint();
  }
}
function pause() {
  if (window.speechSynthesis) speechSynthesis.cancel();
  if (timer) {
    tick(true);
    pausedMs = timeLeftMs;
    clearInterval(timer);
    timer = null;
    checkpoint(true);
    paint();
  }
}
function reset() {
  pause();
  discardTimer();
  if (window.speechSynthesis) speechSynthesis.cancel();
  steps = [];
  idx = 0;
  render();
}
function backup() {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([MissionHistory.exportJSON(data)], { type: "application/json" }),
  );
  a.download = "mission15-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function importMissing(file) {
  if (!file) return;
  if (blocked) return alert("History unreadable. Export any temporary changes and use Restore backup.");
  try {
    const originStore = historyNamespace;
    const incoming = parseHistory(await file.text());
    if (originStore !== historyNamespace) return;
    const { next, added, conflicts } = MissionHistory.preview(data, incoming);
    const kept = conflicts.map(id => {
      const [w, d] = id.split("-");
      return "Week " + w + " " + days[d];
    });
    const message = kept.length ? "\nKeeping local entries for " + kept.join(", ") + "." : "";
    if (!added) return alert("No new sessions." + message);
    if (!confirm("Import " + added + " missing sessions?" + message)) return;
    if (!historyStore.unchanged())
      return alert("History changed in another tab. Reload before importing.");
    if (save(next)) {
      data = next;
      render();
    }
  } catch {
    alert("Invalid backup");
  }
}
async function restore(f) {
  if (!f) return;
  try {
    const originStore = historyNamespace;
    const d = parseHistory(await f.text());
    if (originStore !== historyNamespace) return;
    if (confirm("Replace all training history on this device? This removes sessions missing from the backup.") && save(d)) {
      blocked = false;
      data = d;
      render();
    }
  } catch {
    alert("Invalid backup");
  }
}
function toggleVoice(v) {
  voiceEnabled = v;
  try {
    localStorage.setItem("mission15-voice", String(v));
  } catch {}
  if (v) speak("Voice guidance enabled");
  else if (window.speechSynthesis) speechSynthesis.cancel();
}
function speak(t) {
  if (
    !voiceEnabled ||
    !window.speechSynthesis ||
    !window.SpeechSynthesisUtterance
  )
    return;
  speechSynthesis.cancel();
  let u = new SpeechSynthesisUtterance(t);
  u.lang = "en-US";
  u.rate = 0.95;
  speechSynthesis.speak(u);
}
function metric(w, k, v, input) {
  let r = (data[w + "-0"] ??= { results: {}, done: false });
  r.metrics ??= {};
  if (v === "") delete r.metrics[k];
  else if (Number.isFinite(+v) && +v > 0 && (k !== "fat" || +v <= 100))
    r.metrics[k] = +v;
  if (input) input.value = r.metrics[k] ?? "";
  save();
  showMetrics();
}
function graph(vals, unit) {
  let valid = vals.filter((v) => typeof v === "number" && Number.isFinite(v));
  if (!valid.length) return "<p>No measurements yet.</p>";
  let lo = Math.min(...valid),
    hi = Math.max(...valid);
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }
  let points = vals.map((v, i) =>
    typeof v === "number"
      ? [30 + i * 37, 110 - ((v - lo) / (hi - lo)) * 85]
      : null,
  );
  return (
    '<svg role="img" aria-label="Weekly trend" viewBox="0 0 320 145"><path d="M30 15V115H300" stroke="#627154" fill="none"/>' +
    points
      .map((p, i) =>
        p
          ? '<circle cx="' +
            p[0] +
            '" cy="' +
            p[1] +
            '" r="4" fill="#08766d"/><text x="' +
            p[0] +
            '" y="' +
            (p[1] - 8) +
            '" fill="#173734" font-size="10" text-anchor="middle">' +
            vals[i].toFixed(1) +
            "</text>"
          : "",
      )
      .join("") +
    points
      .map((p, i) =>
        p && points[i - 1]
          ? '<path d="M' +
            points[i - 1].join(" ") +
            " L" +
            p.join(" ") +
            '" stroke="#549e97" stroke-width="2"/>'
          : "",
      )
      .join("") +
    Array.from(
      { length: 8 },
      (_, i) =>
        '<text x="' +
        (30 + i * 37) +
        '" y="135" fill="#516c68" font-size="10" text-anchor="middle">W' +
        (i + 1) +
        "</text>",
    ).join("") +
    "</svg><small>" +
    unit +
    "</small>"
  );
}
function showMetrics() {
  const current = document.getElementById("metrics");
  let el = document.createElement("section");
  el.id = "metrics";
  let weeks = Array.from({ length: 8 }, (_, i) => i + 1);
  let metrics = (w, k) => data[w + "-0"]?.metrics?.[k];
  el.innerHTML =
    "<h2>Body composition</h2><p>Weekly measurements, stored with your existing backup.</p>" +
    weeks
      .map(
        (w) =>
          '<div class="flex"><label>W' +
          w +
          ' Weight (lb) <input type="number" min="1" step=".1" value="' +
          esc(metrics(w, "weight")) +
          '" onchange="metric(' +
          w +
          ',\'weight\',this.value,this)"></label><label>Body fat (%) <input type="number" min=".1" max="100" step=".1" value="' +
          esc(metrics(w, "fat")) +
          '" onchange="metric(' +
          w +
          ',\'fat\',this.value,this)"></label><label>Waist (in) <input type="number" min="1" step=".1" value="' +
          esc(metrics(w, "waist")) +
          '" onchange="metric(' +
          w +
          ",'waist',this.value,this)\"></label></div>",
      )
      .join("") +
    '<div class="charts"></div>';
  const charts =
    current?.querySelector(".charts") || el.querySelector(".charts");
  charts.innerHTML =
    ["weight", "fat", "waist"]
      .map(
        (k, i) =>
          "<h3>" +
          ["Weight", "Body fat", "Waist"][i] +
          "</h3>" +
          graph(
            weeks.map((w) => metrics(w, k)),
            ["lb", "%", "in"][i],
          ),
      )
      .join("") +
    "<h3>Monday push-ups</h3>" +
    graph(
      weeks.map((w) => {
        let r = data[w + "-0"]?.results || {};
        return [r["0-0"], r["0-1"]].every(validResult)
          ? +r["0-0"] + +r["0-1"]
          : null;
      }),
      "total reps",
    ) +
    "<h3>Monday plank</h3>" +
    graph(
      weeks.map((w) => {
        let r = data[w + "-0"]?.results || {};
        return [r["4-0"], r["4-1"]].every(validResult)
          ? Math.max(+r["4-0"], +r["4-1"])
          : null;
      }),
      "best round, seconds",
    );
  if (!current) app.append(el);
}

if (!document.documentElement.hasAttribute("data-bundled") && "serviceWorker" in navigator && location.protocol.startsWith("http"))
  navigator.serviceWorker.register("./sw.js").catch(() => {});
