const {days, focus, plan} = MissionScheduler;
const key = MissionHistory.key;
const validResult = MissionHistory.validResult;
let historyNamespace = key;
const historyStore = MissionHistory.create(() => ({
  getItem: () => localStorage.getItem(historyNamespace),
  setItem: (_, value) => {
    localStorage.setItem(historyNamespace, value);
    mirrorHistory();
  },
}), (d, i) => {
  const name = plan[d][i]?.[0];
  return Boolean(timedSides[name] || alternatingSides[name]);
});
const parseHistory = historyStore.parse;
function mirrorHistory() {
  const profile = historyNamespace;
  MissionDB.migrate(profile,parseHistory).catch(()=>{
    if (historyNamespace === profile)
      document.querySelector("#mirrorWarning")?.removeAttribute("hidden");
  });
}
function loadHistory() {
  const history = historyStore.read();
  document.querySelector("#mirrorWarning")?.setAttribute("hidden","");
  mirrorHistory();
  return history;
}
let data = {}, blocked = false, voiceEnabled = false;
try {
  data = loadHistory();
} catch {
  blocked = true;
  alert(
    "History unreadable. Changes are temporary until you restore a backup.",
  );
}
try {
  voiceEnabled = localStorage.getItem("mission15-voice") === "true";
} catch {}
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
let timeLeftMs = 0;
function sidePhase() {
  const step = steps[idx];
  const name = step?.[3];
  if (!timedSides[name]) return null;
  return MissionScheduler.sidePhase(step[1], timeLeftMs);
}
function phaseTitle() {
  const phase = sidePhase();
  const title = steps[idx]?.[0] || "Session summary";
  return phase ? title + " · " + sideText(steps[idx][3], phase.side) : title;
}

function view(t) {
  if (t !== tab) pause();
  tab = t;
  window.scrollTo(0, 0);
  render();
}
let lighter = false, suggestedDate = null;
function choose(w, d, light = false, date = null) {
  suggestedDate = date;
  if (window.speechSynthesis) speechSynthesis.cancel();
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  steps = [];
  idx = 0;
  lighter = light && +d!==6 && +w>2;
  week = +w;
  day = +d;
  view("today");
}
function previewTraining(w,d,light,date) {
  if (steps[idx] || document.getElementById("recovery")) {
    alert("Finish or discard the paused workout before previewing a suggestion.");
    return false;
  }
  choose(w,d,light,date);
  document.getElementById("guideStart").focus({preventScroll:true});
  document.querySelector(".hero").scrollIntoView({block:"start"});
}
function scene(i) {
  return `<div aria-hidden="true" class="scene" style="background-position:${i%2 ? 99.7 : 0.3}% ${0.15+Math.floor(i/2)*33.23}%"></div>`;
}
function workoutHeader(){
  const standard=MissionScheduler.workSeconds(week);
  const work=lighter?30:standard;
  return `<div id="home"></div>
    <section class="hero">${scene(day)}
    <div class="intro">
    <small>${suggestedDate?"Suggested for "+esc(suggestedDate):days[day]} · 15 min</small>
    ${suggestedDate?`<p>Week ${week} · ${days[day]} routine</p>`:""}
    <h2>${focus[day]}</h2>
    <p>${day===6?"7 movements · Gentle recovery":`2 rounds · ${work}s work · ${60-work}s rest`}</p>
    ${day!==6 && standard>30 ? `<label class="pace">Pace<select id="pace" onchange="choose(week,day,this.value==='light',suggestedDate)">
      <option value="standard">Original · ${standard}s / ${60-standard}s</option>
      <option value="light" ${lighter?"selected":""}>Lighter · 30s / 30s</option></select></label>` : ""}
    <button class="primary" id="guideStart" onclick="guideStart()">${steps[idx]?"Resume":"Start"} guided workout</button>
    ${!reviewing ? '<button class="instructorChoice" onclick="enableInstructor()">Use illustrated instructor</button><small>AI preview · technique unverified</small>' : ""}
    <div class="timer"><p id="timerWarning" hidden>Timer recovery unavailable on this device.</p>
      <div id="phase" aria-live="polite">Manual timer</div><div class="clock" id="clock">15:00</div>
      <div class="flex"><button aria-label="Start / resume" onclick="start()">Start timer</button><button onclick="pause()">Pause</button><button id="skip" hidden onclick="skipStep()"></button><button onclick="reset()">Reset</button></div>
    </div><div id="manualFinish" hidden></div></div></section>
    <div class="row heading"><h2>Exercises</h2><button class="text" onclick="document.querySelector('dialog').showModal()">${reviewing?"AI previews on":"Video settings"} ›</button></div>`;
}
function showMetrics() {
  MissionProgress.show(app,{data,plan,focus,days,validResult,backup,restore,importMissing,metric});
}
function render() {
  MissionProgress.close();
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
      `<section><h2>Session check-in</h2><label>Effort (1–10) <input type=number min=1 max=10 value="${esc(r.effort)}" onchange="if(this.validity.valid){record().effort=this.value;save()}else{this.reportValidity();this.value=record().effort??''}"></label><label><input type=checkbox ${r.done ? "checked" : ""} onchange="checkInMission(this.checked,this)"> Mission complete</label>${repeatCheckIn(r)}<p>Stop at the target or end of work interval. Keep movement pain-free.</p></section>`;

    MissionProgress.showHome(document.getElementById("home"), {
      storageKey: historyNamespace+"-profile-v1", week, day, days, choose, history:data, focus, previewTraining,
      done: days.map((_,i)=>!!data[week+"-"+i]?.done),
      settings: ()=>document.querySelector("dialog").showModal(),
      measurements: ()=>{
        view("progress");
        const input = document.querySelector(`#metrics input[aria-label="W${week} Weight (lb)"]`);
        input.focus();
        input.scrollIntoView({block:"center"});
      }
    });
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
    showMetrics();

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
let removedMs = null;
function checkpoint(force = false) {
  if (!steps.length) return;
  if (!steps[idx]) return discardTimer();
  const ms = timer ? timeLeftMs : pausedMs || remaining * 1000;
  if (ms <= 0) return;
  const stamp = [historyNamespace, week, day, idx, remaining].join("/");
  if (!force && stamp === lastWrite) return;
  try {
    localStorage.setItem(checkpointKey(), JSON.stringify({week, day, idx, ms, guided, removedMs, lighter}));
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
  const light = saved.lighter === true && w>2 && d!==6;
  const step = scheduleFor(w,d,light)[i];
  if (!step || ms<=0 || ms>step[1]*1000) return discardTimer();
  const card = document.createElement("section");
  card.id = "recovery";
  card.innerHTML = '<h2>Workout paused</h2><p></p><button>Open paused workout</button> <button>Discard timer</button>';
  card.querySelector("p").textContent = "Week " + w + " · " + days[d] + " · " + step[0] + " · " + Math.ceil(ms/1000) + "s left";
  const [open, discard] = card.querySelectorAll("button");
  discard.onclick = discardTimer;
  open.onclick = () => {
    choose(w,d,light);
    build();
    // Older checkpoints have no skip history. Never assume all prior steps ran.
    removedMs = MissionScheduler.summarize(steps,saved.removedMs) ? saved.removedMs : null;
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
  steps = scheduleFor(week,day,lighter);
  removedMs = steps.map(()=>0);
}
function scheduleFor(week,day,light=false) {
  return MissionScheduler.scheduleFor(week,day,targetText,light);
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
  const pace = document.getElementById("pace");
  if (pace) pace.disabled = !!steps[idx];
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
  const summary = document.getElementById("manualFinish");
  summary.hidden = guided || !!steps[idx];
  if (!summary.hidden) summary.innerHTML = sessionSummary() + finishActions();
  guidePaint();
}
function sessionSummary() {
  const stats = MissionScheduler.summarize(steps,removedMs);
  if (!stats) return '<p>Earlier timer data is incomplete. Review your results before marking this mission.</p>';
  const {seconds,finished,skipped,shortened} = stats;
  const time = Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
  const message = !finished ? "Take it at your own pace." : skipped ?
    "Every interval counts. Build from here." : "You finished every exercise interval.";
  return `<div class="recap">
    <h3>${esc(focus[day])}</h3><p>${message}</p>
    <dl><div><dt>Timer</dt><dd>${time}</dd></div>
    <div><dt>Finished</dt><dd>${finished}</dd></div>
    <div><dt>Skipped</dt><dd>${skipped}</dd></div></dl>
    <small>Exercise intervals · ${finished+skipped} total</small>
    ${shortened ? `<small>Other steps shortened or skipped · ${shortened}</small>` : ""}
    </div>`;
}
function repeatCheckIn(session) {
  if (!session.done) return "";
  if (session.workoutDates?.includes(MissionHistory.localDay()))
    return "<small>Logged today. Uncheck to undo today’s entry.</small>";
  return '<button class="text" onclick="checkInMission(true)">Log another workout today</button>';
}
function checkInMission(complete, input) {
  const dates = record().workoutDates || [];
  const today = MissionHistory.localDay();
  const date = !complete && dates.length && !dates.includes(today) ? dates.at(-1) : today;
  if (date !== today && !confirm("Remove this mission from "+date+"?")) {
    input.checked = true;
    return;
  }
  if (saveCheckIn(complete,date)) render();
  else if (input) input.checked = !!record().done;
}
function finishActions() {
  const done = record().workoutDates?.includes(MissionHistory.localDay());
  const repeat = record().done && !done;
  const {count,next} = MissionProgress.achievements(data);
  const stats = MissionScheduler.summarize(steps,removedMs);
  const note = done ? "Already counted in your progress." :
    !stats || stats.skipped ? "Only mark complete if you finished the exercises." :
    repeat ? "Log today’s workout without adding another program credit." :
    next && count+1===next[0] ? "Mark complete to earn “"+next[1]+"”." :
    "Mark complete only if you finished the mission.";
  return `<div class="finishActions"><p>${note}</p>
    <button class="primary" onclick="${done?"leaveSummary()":"finishMission()"}">${done?"Back to workout":repeat?"Log today’s workout":"Mark mission complete"}</button>
    ${done?"":'<button class="text" onclick="leaveSummary()">Leave without marking complete</button>'}</div>`;
}
function leaveSummary() {
  lighter = false;
  suggestedDate = null;
  steps = [];
  idx = 0;
  if (guided) guideClose();
  else { render(); document.querySelector("#guideStart").focus(); }
}
function saveCheckIn(complete,date) {
  const id = week+"-"+day;
  const updated = {...data,[id]:MissionHistory.checkIn(record(),date,complete)};
  let current = false;
  try { current = !blocked && historyStore.unchanged(); } catch {}
  if (!current) {
    alert("Mission not saved. Check storage or reload to review changes.");
    return;
  }
  if (!save(updated)) return;
  data = updated;
  return true;
}
function finishMission() {
  if (!steps.length || steps[idx]) return;
  const today = MissionHistory.localDay();
  if (record().workoutDates?.includes(today)) return leaveSummary();
  const repeat = record().done;
  const {count,next} = MissionProgress.achievements(data);
  if (!saveCheckIn(true,today)) return;
  leaveSummary();
  const notice = document.createElement("div");
  notice.className = "missionNotice";
  notice.tabIndex = -1;
  notice.setAttribute("role","status");
  notice.textContent = repeat ? "Workout added to your calendar" : next && count+1===next[0] ? "Achievement earned · "+next[1] : "Mission saved · "+(count+1)+" of 56";
  document.querySelector(".hero").before(notice);
  notice.focus();
}
function tick(silent = false) {
  if (!timer) return;
  const now = Date.now();
  const previousSide = sidePhase()?.side;
  let previous = idx;
  ({idx,end,timeLeftMs,remaining} = MissionScheduler.advance(steps,idx,end,now));
  if (idx >= steps.length) {
    clearInterval(timer);
    timer = null;
  }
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
  const now = Date.now();
  const left = timer ? end-now : pausedMs || remaining*1000;
  const prep = hasLeadIn() && remaining > PREP_SECONDS;
  const cut = Math.max(0,left - (prep ? PREP_SECONDS*1000 : 0));
  if (removedMs) removedMs[idx] += cut;
  // Keep a short preview when skipping the rest of a lead-in interval.
  if (prep) {
    if (timer) {
      end = Math.min(end, now + PREP_SECONDS * 1000);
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
    end = Math.min(end, now);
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
  lighter = false;
  suggestedDate = null;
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
if (!document.documentElement.hasAttribute("data-bundled") && "serviceWorker" in navigator && location.protocol.startsWith("http"))
  navigator.serviceWorker.register("./sw.js").catch(() => {});
