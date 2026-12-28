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
const accountStartup = document.getElementById("accountStartup");
let accountsReady = !accountStartup;
let guestStartupSelected = false;

function loadGuestHistory() {
  try { data = loadHistory(); }
  catch {
    blocked = true;
    alert("History unreadable. Changes are temporary until you restore a backup.");
  }
}
if (accountsReady) loadGuestHistory();

async function finishAccountStartup() {
  if (!accountStartup?.isConnected) return;
  await splashMinimumDisplay;
  if (!accountStartup.isConnected) return;
  const moveFocus = accountStartup.contains(document.activeElement);
  accountStartup.remove();
  document.querySelector("main").hidden = false;
  performance.mark("m15-home-visible");
  if (moveFocus) {
    const title = document.querySelector("main header h1");
    title.tabIndex = -1;
    title.focus();
  }
}

if (accountStartup) {
  const guest = document.getElementById("continueStartupGuest");
  guest.hidden = false;
  guest.onclick = () => {
    guestStartupSelected = true;
    accountsReady = true;
    loadGuestHistory();
    const account = document.getElementById("accountButton");
    account.textContent = "Retry sign-in";
    account.onclick = () => location.reload();
    render();
    finishAccountStartup();
  };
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
  if (t==="today" && !selectedRoutine && !guided && steps[idx]) {
    pause();
    if (checkpoint(true)) {steps=[];idx=0}
  }
  tab = t;
  window.scrollTo(0, 0);
  render();
}
let lighter = false, suggestedDate = null;
function choose(w, d, light = false, date = null) {
  pause();
  selectedRoutine=true;
  suggestedDate = date;
  if (window.speechSynthesis) speechSynthesis.cancel();
  steps = [];
  idx = 0;
  lighter = light && +d!==6 && +w>2;
  week = +w;
  day = +d;
  view("today");
}
function previewTraining(w,d,light,date) {
  choose(w,d,light,date);
  document.getElementById("guideStart").focus({preventScroll:true});
  document.querySelector(".hero").scrollIntoView({block:"start"});
}
function scene(i) {
  return `<div aria-hidden="true" class="scene" style="background-position:${i%2 ? 99.7 : 0.3}% ${0.15+Math.floor(i/2)*33.23}%"></div>`;
}
function launchWorkout(asGuide) {
  const saved=savedWorkouts().some(s=>s.day===day && s.week===week);
  if (!steps.length && saved) return recover(week,day,asGuide);
  if (asGuide) guideStart();
  else start();
}
const exerciseCatalog = new Map();
plan.forEach((routine, index) => {
  for (const [name] of routine) {
    if (!exerciseCatalog.has(name)) exerciseCatalog.set(name, new Set());
    exerciseCatalog.get(name).add(focus[index]);
  }
});
const exerciseNames = [...exerciseCatalog.keys()].sort((a,b) => a.localeCompare(b));
let exploreSection = "workouts";
let exerciseQuery = "";
let favoritesOnly = false;

const favoritesKey = (profile = historyNamespace) => profile + "-favorites-v1";

function readFavorites(profile = historyNamespace) {
  try {
    const saved = JSON.parse(localStorage.getItem(favoritesKey(profile)) || "[]");
    return new Set(Array.isArray(saved) ? saved.filter(name => exerciseCatalog.has(name)) : []);
  } catch {
    return new Set();
  }
}

function exploreNavigation() {
  return `<div class="exploreSections" role="group" aria-label="Explore sections">
    <button aria-pressed="${exploreSection === "workouts"}" data-explore="workouts" onclick="switchExplore(this)">Workouts</button>
    <button aria-pressed="${exploreSection === "exercises"}" data-explore="exercises" onclick="switchExplore(this)">Exercises</button>
  </div>`;
}

function switchExplore(button) {
  exploreSection = button.dataset.explore;
  explore();
  app.querySelector(`[data-explore="${exploreSection}"]`).focus();
}

function renderExerciseLibrary() {
  app.innerHTML = `<h2>Explore</h2>${exploreNavigation()}
    <label class="exerciseSearch">Search exercises
      <input type="search" value="${esc(exerciseQuery)}" placeholder="Try squats or lower body" maxlength="80">
    </label>
    <button type="button" class="favoritesFilter" aria-pressed="${favoritesOnly}">Favorites</button>
    <p class="exerciseCount" role="status"></p>
    <ul class="exerciseResults" aria-label="Exercises"></ul>`;
  const search = app.querySelector("input");
  const results = app.querySelector(".exerciseResults");
  const count = app.querySelector(".exerciseCount");
  const favoritesFilter = app.querySelector(".favoritesFilter");
  const normalize = value => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  function filter() {
    exerciseQuery = search.value;
    const query = normalize(exerciseQuery);
    const favorites = readFavorites();
    const names = exerciseNames.filter(name =>
      (!favoritesOnly || favorites.has(name)) &&
      [name, ...exerciseCatalog.get(name)].some(value => normalize(value).includes(query))
    );
    if (names.length) {
      count.textContent = `${names.length} ${names.length===1?"exercise":"exercises"}`;
    } else if (favoritesOnly && !favorites.size) {
      count.textContent = "No favorites yet. Turn off Favorites to browse and save exercises.";
    } else {
      count.textContent = favoritesOnly ? "No favorites match your search." :
        "No exercises found. Try another name or workout.";
    }
    results.innerHTML = names.map(name => `<li><button class="routine" type="button" value="${esc(name)}"${favorites.has(name) ? ' aria-description="Saved to favorites"' : ""}>
      <span>${esc(name)}<small>${esc([...exerciseCatalog.get(name)].join(" · "))}</small></span>
      <span aria-hidden="true" class="exerciseArrow">${favorites.has(name) ? "★" : "›"}</span></button></li>`).join("");
  }
  search.addEventListener("input", filter);
  favoritesFilter.onclick = () => {
    favoritesOnly = !favoritesOnly;
    favoritesFilter.setAttribute("aria-pressed", favoritesOnly);
    filter();
  };
  results.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || !results.contains(button)) return;
    showExerciseDetails(button, () => {
      if (!results.isConnected) return;
      filter();
      const item = Array.from(results.querySelectorAll("button")).find(row => row.value === button.value);
      (item || favoritesFilter).focus();
    });
  });
  filter();
}

function showExerciseDetails(button, refreshFavorites) {
  const name = button.value;
  const profile = historyNamespace;
  let favoritesChanged = false;
  const sheet = document.createElement("dialog");
  sheet.className = "exerciseSheet";
  sheet.setAttribute("aria-labelledby", "exerciseDetailTitle");
  sheet.innerHTML = `<div class="row">
      <h2 id="exerciseDetailTitle">${esc(name)}</h2><button type="button" aria-label="Close" autofocus>×</button>
    </div>
    <div class="body">
      <div class="sideCue" role="status"></div>
      ${exerciseMedia(name)}
      <button type="button" class="changeSide">Switch sides</button>
      <p>${esc(cues[name])}</p>
      <small>In ${esc([...exerciseCatalog.get(name)].join(", "))}</small>
      <button type="button" class="favoriteAction"></button>
      <small class="favoriteStatus" role="status"></small>
    </div>`;
  const favoriteButton = sheet.querySelector(".favoriteAction");
  const favoriteStatus = sheet.querySelector(".favoriteStatus");
  const favoritesLabel = saved => saved ? "Remove from favorites" : "Save to favorites";
  favoriteButton.textContent = favoritesLabel(readFavorites(profile).has(name));
  favoriteButton.onclick = () => {
    if (historyNamespace !== profile) return sheet.close();
    const favorites = readFavorites(profile);
    const adding = !favorites.has(name);
    if (adding) favorites.add(name);
    else favorites.delete(name);
    try {
      localStorage.setItem(favoritesKey(profile), JSON.stringify([...favorites]));
    } catch {
      favoriteStatus.textContent = "Couldn't update favorites. Check your device storage.";
      return;
    }
    favoritesChanged = true;
    favoriteButton.textContent = favoritesLabel(adding);
    favoriteStatus.textContent = adding ? "Saved to favorites on this device." : "Removed from favorites.";
  };
  sheet.querySelector("[aria-label=Close]").onclick = () => sheet.close();
  sheet.onclose = () => {
    sheet.querySelector("video")?.pause();
    sheet.querySelector("canvas")?.setPlaying?.(false);
    sheet.remove();
    if (favoritesChanged) refreshFavorites();
    else if (button.isConnected) button.focus();
  };
  document.body.append(sheet);
  const body = sheet.querySelector(".body");
  bindPreviewSides(body, name);
  sheet.showModal();
  openCardFrames(body);
}

function explore(category="All"){
  if (exploreSection === "exercises") return renderExerciseLibrary();
  const groups={All:[0,1,2,3,4,5,6],Strength:[0,1,2,4],Cardio:[3,5],Mobility:[6]};
  const saved=savedWorkouts();
  app.innerHTML=`<h2>Explore</h2>${exploreNavigation()}
    ${customRoutineCards()}
    <div class="filters">${Object.keys(groups).map(k=>`<button aria-pressed="${category===k}" onclick="explore('${k}')">${k}</button>`).join("")}</div>
    ${groups[category].map(i=>`<button class="routine" onclick="routineDetails(${i})">
      ${scene(i)}<span>${focus[i]}<small>${saved.some(s=>s.week===week && s.day===i)?"In progress":"15 min · "+plan[i].length+" moves"}</small></span>›</button>`).join("")}
    <button class="other text" onclick="view('program')">View 8-week program ›</button>`;
}
function routineDetails(i){
  const sheet=document.createElement("dialog");
  sheet.className="routineSheet";
  sheet.setAttribute("aria-label",focus[i]);
  const saved=savedWorkouts().some(s=>s.day===i && s.week===week);
  sheet.innerHTML=`<div class="row"><h2>${focus[i]}</h2><button aria-label="Close" onclick="this.closest('dialog').close()">×</button></div>
    ${scene(i)}<small>Week ${week} · 15 min · ${i===6?"Gentle recovery":"2 rounds"}</small>
    ${plan[i].map(([name,t])=>`<p class="row"><b>${name}</b><small>${targetText(name,t)}</small></p>`).join("")}
    <button class="primary">${saved?"Resume workout":"Start workout"}</button>
    <button class="other text">Choose for today</button>`;
  sheet.onclose=()=>sheet.remove();
  sheet.querySelector(".primary").onclick=()=>{sheet.close();choose(week,i);launchWorkout(true)};
  sheet.querySelector(".other").onclick=()=>{sheet.close();choose(week,i)};
  document.body.append(sheet);
  sheet.showModal();
}

function workoutHeader(){
  const standard=MissionScheduler.workSeconds(week);
  const work=lighter?30:standard;
  return `<div id="home"></div>
    <section class="hero">${scene(day)}<span class="todayLabel">Today’s workout</span>
    <div class="intro">
    <small>${suggestedDate?"Suggested for "+esc(suggestedDate):days[day]} · 15 min</small>
    ${suggestedDate?`<p>Week ${week} · ${days[day]} routine</p>`:""}
    <h2>${focus[day]}</h2>
    <p>${day===6?"7 movements · Gentle recovery":`2 rounds · ${work}s work · ${60-work}s rest`}</p>
    ${day!==6 && standard>30 ? `<label class="pace">Pace<select id="pace" onchange="choose(week,day,this.value==='light',suggestedDate)">
      <option value="standard">Original · ${standard}s / ${60-standard}s</option>
      <option value="light" ${lighter?"selected":""}>Lighter · 30s / 30s</option></select></label>` : ""}
    <button class="primary" id="guideStart" onclick="launchWorkout(true)">${steps[idx]?"Resume workout":"Start workout"}</button>
    ${!reviewing ? '<button class="instructorChoice" onclick="enableInstructor()">Use illustrated instructor</button><small>AI preview · technique unverified</small>' : ""}
    </div></section>
    <button class="other text" onclick="exploreSection='workouts';view('explore')">⇄　Choose another workout</button>
    <div class="manual">
    <div class="timer">
      <div id="phase" aria-live="polite">Manual timer</div><div class="clock" id="clock">15:00</div>
      <div class="flex"><button aria-label="Start / resume" onclick="launchWorkout(false)">Start manual timer</button><button onclick="pause()">Pause</button><button id="skip" hidden onclick="skipStep()"></button><button onclick="if(confirm('Reset this timer? Logged results will stay.'))reset()">Reset</button></div>
    </div><div id="manualFinish" hidden></div></div>
    <div class="row heading"><h2>Exercises</h2><button class="text" onclick="document.querySelector('dialog').showModal()">${reviewing?"AI previews on":"Video settings"} ›</button></div>`;
}
function showProgress() {
  MissionProgress.show(app,{custom:customProgress(),saved:savedWorkouts().map(s=>({...s,...positionInfo(s)})),recover,removeSaved,data,plan,focus,days,validResult,backup,restore,importMissing,week,saveMeasurements});
}
function render() {
  if (!accountsReady) return;
  MissionProgress.close();
  document.querySelector("#speech").checked=voiceEnabled;
  document.querySelectorAll("nav button").forEach((b,i)=>b.setAttribute("aria-current",["today","explore","progress","profile"][i]===(tab==="program"?"explore":tab)?"page":"false"));
  app.dataset.tab=tab;
  document.querySelector("#streak").textContent=MissionHistory.consistency(data).current+" day streak";
  if (tab === "today" || tab==="profile") {
    if (tab==="today" && accountsReady && !selectedRoutine && !steps.length) {
      const latest=savedWorkouts()[0];
      if (latest) {week=latest.week;day=latest.day;lighter=!!latest.lighter}
      else {
        const suggestion=MissionProgress.dailyPick(historyNamespace+"-profile-v1",week,data);
        if (suggestion) {day=suggestion.day; lighter=suggestion.lighter}
      }
    }
    let r = record();
    app.innerHTML = tab==="profile" ? '<div id="home"></div>' :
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
            ${exerciseMedia(n,false,true)}<p>${esc(cues[n])}</p>
            <div class=flex>${Array.from({ length: day === 6 ? 1 : 2 }, (_, j) => timedSides[n] || alternatingSides[n] ? sideFields(n, i+"-"+j) : `<label>Round ${j + 1} <input aria-label="${n} round ${j + 1} actual" placeholder="Actual" value="${esc(r.results[i + "-" + j])}" onchange="put('${i}-${j}',this.value)"></label>`).join("")}</div></div></article>`,
        )
        .join("") +
      `<section><h2>Session check-in</h2><label>Effort (1–10) <input type=number min=1 max=10 value="${esc(r.effort)}" onchange="if(this.validity.valid){record().effort=this.value;save()}else{this.reportValidity();this.value=record().effort??''}"></label><label><input type=checkbox ${r.done ? "checked" : ""} onchange="checkInMission(this.checked,this)"> Mission complete</label>${repeatCheckIn(r)}<p>Stop at the target or end of work interval. Keep movement pain-free.</p></section>`;

    MissionProgress.showHome(document.getElementById("home"), {
      streak:MissionHistory.consistency(data).current,profilePage:tab==="profile", storageKey: historyNamespace+"-profile-v1", week, day, days, choose, history:data, focus, previewTraining,
      coachingKey:historyNamespace+"-coaching-v1",customHistory:()=>customState().history,
      done: days.map((_,i)=>!!data[week+"-"+i]?.done),
      settings: ()=>document.querySelector("dialog").showModal(),
      measurements: ()=>{
        view("progress");
        const button = document.getElementById("logMeasurements");
        button.scrollIntoView({block:"center"});
        button.focus();
        button.click();
      }
    });
    if (tab==="profile") return;
    app.querySelectorAll("article .body").forEach((body,i) => {
      if (body.querySelector(".sideCue")) bindPreviewSides(body,plan[day][i][0]);
    });
    if (steps.length) paint();
    else if (accountsReady) offerRecovery();
  } else if (tab==="explore") {
    explore();
  } else if (tab === "program") {
    app.innerHTML =
      "<h2>Your program</h2><p>8 weeks · 56 sessions</p>" +
      Array.from({ length: 8 }, (_, i) =>
        `<div class="weekGrid"><h3>Week ${i+1}</h3>${days.map((d,j)=>`
        <button onclick="choose(${i+1},${j})">${scene(j)}<small>${d} ${data[i+1+"-"+j]?.done?"✓":""}</small>${focus[j]}</button>`).join("")}</div>`
      ).join("");
  } else {
    showProgress();

  }
}
// Positions are separate from v1 history. A saved position never owns a running clock.
const checkpointKey = () => historyNamespace+"-timer-v1";
const positionsKey = () => historyNamespace+"-positions-v2";
const slotId = () => week+"-"+day;
let lastWrite="", removedMs=null, selectedRoutine=false, preparation;
function validPosition(s,id) {
  if (!s || !/^[1-8]-[0-6]$/.test(id) || id!==s.week+"-"+s.day ||
      ![s.week,s.day,s.idx,s.ms].every(Number.isSafeInteger) ||
      typeof s.guided!=="boolean" || s.ms<=0) return false;
  const list=scheduleFor(s.week,s.day,s.lighter===true);
  return !!list[s.idx] && s.ms<=list[s.idx][1]*1000 &&
    (s.updated==null || Number.isSafeInteger(s.updated)) &&
    (s.removedMs==null || !!MissionScheduler.summarize(list,s.removedMs));
}
function readPositions() {
  const all=JSON.parse(localStorage.getItem(positionsKey()) || "{}");
  if (!all || typeof all!=="object" || Array.isArray(all) ||
      Object.entries(all).some(([id,s])=>!validPosition(s,id))) throw Error("Unreadable saved workouts");
  const legacy=localStorage.getItem(checkpointKey());
  if (legacy) {
    let s;
    try {s=JSON.parse(legacy)} catch {}
    const id=s?.week+"-"+s?.day;
    if (validPosition(s,id) && !all[id]) {
      all[id]=s;
      localStorage.setItem(positionsKey(),JSON.stringify(all));
    }
    localStorage.removeItem(checkpointKey());
  }
  return all;
}
function savedWorkouts() {
  try {return Object.values(readPositions()).sort((a,b)=>(b.updated||0)-(a.updated||0))}
  catch {recoveryWarning();return []}
}
function recoveryWarning(){
  document.getElementById("saveWarning").hidden=false;
}
function writePosition(id,value) {
  try {
    const all=readPositions();
    if (value) all[id]=value;
    else if (all[id]) delete all[id];
    else return true;
    localStorage.setItem(positionsKey(),JSON.stringify(all));
    window.dispatchEvent(new Event("mission-saved"));
    return true;
  } catch { recoveryWarning();return false }
}
function discardTimer() {
  lastWrite="";
  if (customSession) return discardCustomRoutine(customSession.id);
  return writePosition(slotId(),null);
}
function checkpoint(force=false) {
  if (!steps.length) return true;
  if (customSession) return checkpointCustom(force);
  if (!steps[idx]) return discardTimer();
  const ms=timer?timeLeftMs:pausedMs||remaining*1000;
  const stamp=[historyNamespace,week,day,idx,remaining].join("/");
  if (ms<=0 || (!force && stamp===lastWrite)) return true;
  if (!writePosition(slotId(),{week,day,idx,ms,guided,removedMs,lighter,updated:Date.now()})) return false;
  lastWrite=stamp;
  return true;
}
function positionInfo(s) {
  const list=scheduleFor(s.week,s.day,s.lighter);
  const left=s.ms/1000+list.slice(s.idx+1).reduce((n,x)=>n+x[1],0);
  const step=list[s.idx];
  const label=s.guided && MissionScheduler.leadIn(list,s.idx) && s.ms<=5000 ?
    "Get ready for "+list[s.idx+1][3] : step[3]||step[0];
  return {percent:Math.floor((900-left)/9),title:focus[s.day],
    detail:"Week "+s.week+" · "+label+" · "+Math.ceil(s.ms/1000)+"s left"};
}
function offerRecovery() {
  if (steps.length || tab!=="today" || document.getElementById("recovery")) return;
  const saved=savedWorkouts().find(s=>!selectedRoutine || slotId()===s.week+"-"+s.day);
  if (!saved) return;
  const {percent,title,detail}=positionInfo(saved);
  const card=document.createElement("section");
  card.id="recovery";
  card.className="hero";
  card.innerHTML=scene(saved.day)+'<div class="intro"><small>Continue your workout</small><h2>'+
    esc(title)+'</h2><p>'+esc(detail)+'</p><progress aria-label="Workout progress" value="'+percent+
    '" max="100"></progress><button class="primary">Resume workout · '+percent+
    '%</button><button class="text">Discard timer</button></div>';
  const [open,discard]=card.querySelectorAll("button");
  open.onclick=()=>recover(saved.week,saved.day);
  discard.onclick=()=>removeSaved(saved.week,saved.day);
  app.querySelector(".hero").before(card);
}
function removeSaved(w,d){
  if (!confirm("Discard the saved timer for "+focus[d]+", week "+w+"? Your logged results will stay.")) return;
  if (writePosition(w+"-"+d,null)) {
    if (w===week && d===day) {steps=[];idx=0}
    selectedRoutine=false;
    render();
  }
}
function recover(w,d,asGuide=false) {
  const s=savedWorkouts().find(x=>x.week===w && x.day===d);
  if (!s) return render();
  choose(w,d,s.lighter);
  build();
  removedMs=s.removedMs??null;
  idx=s.idx;
  pausedMs=timeLeftMs=s.ms;
  remaining=Math.ceil(s.ms/1000);
  lastCountdown=-1;
  document.getElementById("recovery")?.remove();
  guided=asGuide || s.guided;
  if (guided) rememberInstructor();
  document.querySelector("main").inert=guided;
  paint();
  const warm=s.updated!=null && Date.now()-s.updated>=1800000 && idx>0 && day!==6 &&
    confirm("It’s been at least 30 minutes. Repeat the two-minute warm-up before resuming? Cancel to go straight to preparation.");
  prepareResume(warm);
}
function cancelPreparation(){
  clearInterval(preparation);
  if (preparation && guided && document.querySelector("#playPause"))
    document.querySelector("#playPause").textContent="Resume";
  preparation=null;
  document.getElementById("resumePrep")?.remove();
}
function prepareResume(warm){
  cancelPreparation();
  const panel=document.createElement("div");
  panel.id="resumePrep";
  panel.innerHTML='<strong></strong><button type="button">Skip</button>';
  const host=document.querySelector(guided?"#guideDetails":".timer");
  host.prepend(panel);
  if (guided) document.querySelector("#playPause").textContent="Start now";
  let until=Date.now()+(warm?125:5)*1000;
  function refresh(){
    const left=Math.ceil((until-Date.now())/1000);
    if (left<=0) return start();
    panel.firstChild.textContent=left>5?"Warm up · March gently · "+(left-5)+"s":"Get ready · "+left;
    panel.lastChild.hidden=guided && left<=5;
    panel.lastChild.textContent=left>5?"Skip warm-up":"Start now";
  }
  panel.lastChild.onclick=()=>{
    if (until-Date.now()>5000) {until=Date.now()+5000;refresh()}
    else start();
  };
  preparation=setInterval(refresh,200);
  refresh();
  panel.scrollIntoView({block:"nearest"});
  (panel.lastChild.hidden?document.querySelector("#playPause"):panel.lastChild).focus({preventScroll:true});
}
function workoutTitle() {
  return customSession?.routine.name || focus[day];
}

function requestExit(){
  if (!steps[idx]) return customSession ? guideClose() : leaveSummary();
  const isCustom = !!customSession;
  const running=!!timer || !!preparation;
  pause();
  if (!steps[idx]) return;
  const sheet=document.createElement("dialog");
  sheet.id="exitSheet";
  sheet.setAttribute("aria-labelledby","exitTitle");
  sheet.innerHTML='<h2 id="exitTitle">Leaving your workout?</h2><p>'+esc(workoutTitle())+
    ' · Step '+(idx+1)+' of '+steps.length+'</p><button class="primary">Save &amp; exit</button>'+
    '<button>Continue workout</button><button class="danger">Discard workout</button>';
  const [saveExit,stay,discard]=sheet.querySelectorAll("button");
  sheet.onclose=()=>sheet.remove();
  saveExit.onclick=()=>{
    if (!checkpoint(true)) {sheet.querySelector("p").textContent="Storage unavailable. Keep this workout open.";return}
    sheet.close();
    guideClose();
    if (isCustom) return;
    steps=[];idx=0;selectedRoutine=false;
    view("today");
  };
  stay.onclick=()=>{sheet.close();if(running)start()};
  discard.onclick=()=>{
    if (!confirm(isCustom ? "Discard this custom workout?" : "Discard this timer? Logged results will stay.")) return;
    if (!discardTimer()) return;
    sheet.close();guideClose();
    if (isCustom) return;
    steps=[];idx=0;selectedRoutine=false;
    view("today");
  };
  document.body.append(sheet);
  sheet.showModal();
}

function build() {
  steps = scheduleFor(week,day,lighter);
  removedMs = steps.map(()=>0);
}
function scheduleFor(week,day,light=false) {
  return MissionScheduler.scheduleFor(week,day,targetText,light);
}
function paint() {
  globalThis.MissionDevice?.setRunning(Boolean(timer));
  if (customSession) return guidePaint();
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
  document.querySelector("#guideStart").textContent=steps[idx]?"Open guided workout":"Start workout";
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
    <h3>${esc(workoutTitle())}</h3><p>${message}</p>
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
  if (saveCheckIn(complete,date)) {
    if (complete) {pause();discardTimer();steps=[];idx=0}
    render();
  }
  else if (input) input.checked = !!record().done;
}
function finishActions() {
  if (customSession) return `<div class="finishActions">
    <p>Save the time and intervals in your custom workout history.</p>
    <p id="customFinishStatus" role="status"></p>
    <button class="primary" onclick="finishCustomRoutine()">Save workout</button>
    <button class="text" onclick="guideClose()">Save summary for later</button>
  </div>`;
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
function saveCheckIn(complete,date,seconds) {
  const id = week+"-"+day;
  const updated = {...data,[id]:MissionHistory.checkIn(record(),date,complete,seconds)};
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
  const seconds = MissionScheduler.summarize(steps,removedMs)?.seconds;
  if (!saveCheckIn(true,today,seconds)) return;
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
  if (previous !== idx) {
    globalThis.MissionDevice?.cue();
    speak(phaseTitle());
  } else if (previousSide === "Right" && sidePhase()?.side === "Left") {
    globalThis.MissionDevice?.cue();
    speak("Switch sides. " + sideText(steps[idx][3], "Left"));
  }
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
  cancelPreparation();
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
  cancelPreparation();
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
  cancelPreparation();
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
function saveMeasurements(w, values) {
  if (!Number.isInteger(w) || w < 1 || w > 8 ||
      Object.entries(values).some(([key,value])=>
        !["weight","fat","waist"].includes(key) || !Number.isFinite(value) ||
        value <= 0 || (key === "fat" && value > 100))) {
    return "Enter positive values. Body fat must be 100% or less.";
  }
  try {
    if (blocked || !historyStore.unchanged()) return "Reload to review changes before saving.";
  } catch {
    return "Storage is unavailable. Try again.";
  }
  const id=w+"-0";
  const record={...(data[id] || {results:{},done:false})};
  if (Object.keys(values).length) record.metrics=values;
  else delete record.metrics;
  const updated={...data,[id]:record};
  if (!save(updated)) return "Measurements could not be saved. Try again.";
  data=updated;
  showProgress();
}
if (!document.documentElement.hasAttribute("data-bundled") && "serviceWorker" in navigator && location.protocol.startsWith("http"))
  navigator.serviceWorker.register("./sw.js").catch(() => {});
