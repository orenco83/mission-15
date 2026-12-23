// Custom routines, checkpoints and completion records share a separate local store.
let customSession = null;
const customKey = (profile = historyNamespace) => profile + "-custom-v1";
const customId = id => typeof id === "string" && /^[a-f0-9-]{36}$/.test(id);
const customTime = seconds => Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");

function validCustomRoutine(routine) {
  return routine && customId(routine.id) &&
    typeof routine.name === "string" && !!routine.name.trim() && routine.name.length <= 48 &&
    Array.isArray(routine.moves) && routine.moves.length > 0 && routine.moves.length <= 20 &&
    routine.moves.every(move => move && exerciseCatalog.has(move.name) &&
      Number.isInteger(move.work) && move.work >= 10 && move.work <= 180 &&
      (!timedSides[move.name] || move.work % 2 === 0) &&
      Number.isInteger(move.rest) && move.rest >= 0 && move.rest <= 120);
}

function customSchedule(routine) {
  const schedule = [["Warm-up", 120]];
  routine.moves.forEach((move, index) => {
    if (index) {
      const rest = routine.moves[index - 1].rest;
      schedule.push([rest ? "Rest" : "Get ready", rest + PREP_SECONDS]);
    }
    schedule.push([move.name, move.work, null, move.name]);
  });
  return schedule;
}

function validCustomPosition(position) {
  if (!position || !validCustomRoutine(position.routine)) return false;
  const schedule = customSchedule(position.routine);
  return Number.isSafeInteger(position.updated) &&
    Number.isInteger(position.idx) && position.idx >= 0 && position.idx <= schedule.length &&
    Number.isSafeInteger(position.ms) &&
    (position.idx === schedule.length ? position.ms === 0 :
      position.ms > 0 && position.ms <= schedule[position.idx][1] * 1000) &&
    !!MissionScheduler.summarize(schedule, position.removed);
}

function readCustom() {
  const raw = localStorage.getItem(customKey());
  if (raw === null) return {routines: {}, positions: {}, history: []};
  const store = JSON.parse(raw);
  const map = value => value && typeof value === "object" && !Array.isArray(value);
  if (!store || !map(store.routines) || !map(store.positions) || !Array.isArray(store.history) ||
      Object.entries(store.routines).some(([id, routine]) => !validCustomRoutine(routine) || id !== routine.id) ||
      Object.entries(store.positions).some(([id, position]) => !customId(id) || !validCustomPosition(position)) ||
      store.history.some(item => !item || !customId(item.id) || typeof item.name !== "string" ||
        typeof item.date !== "string" || ![item.seconds, item.finished, item.skipped].every(Number.isSafeInteger))) {
    throw new Error("Custom routine data is unreadable");
  }
  return store;
}

function updateCustom(change) {
  try {
    const store = readCustom();
    if (change(store) === false) return false;
    localStorage.setItem(customKey(), JSON.stringify(store));
    return true;
  } catch {
    recoveryWarning();
    return false;
  }
}

function customState() {
  try { return readCustom(); }
  catch { recoveryWarning(); return {routines: {}, positions: {}, history: []}; }
}

function customDuration(routine) {
  return customSchedule(routine).reduce((total, step) => total + step[1], 0);
}

function latestCustomPosition(positions, routineId) {
  return Object.entries(positions).filter(([,position])=>position.routine.id===routineId)
    .sort((a,b)=>b[1].updated-a[1].updated)[0];
}

function customRoutineArt(routine) {
  // The card artwork is decorative. Reuse the first movement's program artwork.
  const index = plan.findIndex(moves=>moves.some(([name])=>name===routine.moves[0].name));
  return scene(index < 0 ? 6 : index);
}

function customRoutineMeta(routine) {
  const seconds = customDuration(routine);
  const minutes = Math.floor(seconds/60);
  const remainder = seconds%60;
  const time = minutes + " min" + (remainder ? " " + remainder + " sec" : "");
  return time + " · " + routine.moves.length + (routine.moves.length===1?" exercise":" exercises");
}

function customRoutineCards() {
  const {routines, positions} = customState();
  return `<div class="customRoutines">
    <div class="row"><h3>My routines</h3><button type="button" class="createCustomRoutine" onclick="editCustomRoutine()">Create routine</button></div>
    <small>Saved on this device</small>
    ${Object.values(routines).map(routine => {
      const saved = latestCustomPosition(positions, routine.id);
      return `<button class="routine customRoutineCard" type="button" data-routine="${routine.id}" onclick="showCustomRoutine(this)">
        ${customRoutineArt(routine)}
        <span>${esc(routine.name)}<small>${customRoutineMeta(routine)}</small>
          ${saved ? '<small class="customPaused">In progress</small>' : ""}</span>
        <span class="customCardArrow" aria-hidden="true">›</span>
      </button>`;
    }).join("")}</div>`;
}

function showCustomRoutine(card) {
  const {routines, positions} = customState();
  const routine = routines[card.dataset.routine];
  if (!routine) return render();
  const saved = latestCustomPosition(positions, routine.id);
  const workout = saved?.[1].routine || routine;
  const sheet = document.createElement("dialog");
  sheet.className = "routineSheet customRoutineSheet";
  sheet.setAttribute("aria-labelledby", "customRoutineTitle");
  sheet.innerHTML = `<div class="row"><h2 id="customRoutineTitle">${esc(routine.name)}</h2>
      <button type="button" aria-label="Close" autofocus>×</button></div>
    ${customRoutineArt(workout)}
    <small>${customRoutineMeta(workout)}${saved?" · In progress":""}</small>
    <ol class="customRoutinePreview">${workout.moves.map((move,index)=>`<li>
      <b>${esc(move.name)}</b><small>${move.work} sec work${index<workout.moves.length-1 && move.rest ? " · "+move.rest+" sec rest" : ""}</small>
    </li>`).join("")}</ol>
    ${saved && JSON.stringify(workout.moves)!==JSON.stringify(routine.moves) ?
      "<p>Your paused workout keeps its original exercises and timing.</p>" : ""}
    <button class="primary">${saved?"Resume workout":"Start workout"}</button>
    <button type="button" class="other text">Edit routine</button>`;
  sheet.querySelector("[aria-label=Close]").onclick = () => sheet.close();
  sheet.querySelector(".primary").onclick = () => {
    sheet.close();
    if (saved) resumeCustomRoutine(saved[0]);
    else startCustomRoutine(routine.id);
  };
  sheet.querySelector(".other").onclick = () => {
    sheet.close();
    editCustomRoutine(routine.id);
  };
  sheet.onclose = () => {
    sheet.remove();
    if (card.isConnected && !guided && !document.querySelector(".customEditor[open]")) card.focus();
  };
  document.body.append(sheet);
  sheet.showModal();
}

function editCustomRoutine(id) {
  if (!accountsReady) return;
  const existing = id ? customState().routines[id] : null;
  if (id && !existing) return;
  const profile = historyNamespace;
  const draft = existing ? structuredClone(existing) : {id: crypto.randomUUID(), name: "", moves: []};
  const sheet = document.createElement("dialog");
  sheet.className = "customEditor";
  sheet.setAttribute("aria-labelledby", "customEditorTitle");
  sheet.innerHTML = `<form>
    <div class="row"><h2 id="customEditorTitle">${id?"Edit routine":"Create routine"}</h2>
      <button class="customClose" type="button" aria-label="Close">×</button></div>
    <label>Routine name<input name="name" maxlength="48" value="${esc(draft.name)}" required></label>
    <div class="customMoves"></div>
    <div class="customPicker">
      <label><input name="favorites" type="checkbox"> Choose from favorites</label>
      <label for="customExercise">Exercise</label><select id="customExercise" name="exercise"></select>
      <button type="button" class="addCustomMove">Add exercise</button>
    </div>
    <p class="customFormat">Starts with a two-minute warm-up. Before each exercise, the player shows a five-second preview.</p>
    <p class="customEditorStatus" role="status"></p>
    <button class="primary">Save routine</button>
    ${id ? '<button type="button" class="customDelete text danger">Delete routine</button>' : ""}
  </form>`;
  const form = sheet.querySelector("form");
  const moves = sheet.querySelector(".customMoves");
  const picker = form.elements.exercise;
  const favorites = form.elements.favorites;
  const add = sheet.querySelector(".addCustomMove");
  const status = sheet.querySelector(".customEditorStatus");
  let saved = false;
  function showMoves() {
    moves.innerHTML = draft.moves.map((move, index) => `<fieldset data-index="${index}">
      <legend>${index+1}. ${esc(move.name)}</legend>
      <div class="customTiming">
        <label>Work (sec)<input data-time="work" type="number" min="10" max="180" step="${timedSides[move.name]?2:1}" value="${move.work}" required></label>
        ${index < draft.moves.length-1 ? `<label>Rest after (sec)<input data-time="rest" type="number" min="0" max="120" value="${move.rest}" required></label>` : ""}
      </div>
      <div class="flex">
        <button type="button" data-move="-1" ${index===0?"disabled":""}>Move up</button>
        <button type="button" data-move="1" ${index===draft.moves.length-1?"disabled":""}>Move down</button>
        <button type="button" data-remove class="text danger">Remove</button>
      </div></fieldset>`).join("");
    showPicker();
  }
  function showPicker() {
    const previous = picker.value;
    const selected = favorites.checked ? readFavorites(profile) : null;
    const added = new Set(draft.moves.map(move => move.name));
    const names = exerciseNames.filter(name => !added.has(name) && (!selected || selected.has(name)));
    const placeholder = names.length ? "Choose an exercise" :
      selected ? "No more favorites to add" : "All exercises have been added";
    picker.innerHTML = `<option value="">${placeholder}</option>` +
      names.map(name=>`<option>${esc(name)}</option>`).join("");
    if (names.includes(previous)) picker.value = previous;
    picker.disabled = !names.length;
    updateAddButton();
  }
  function updateAddButton() {
    add.disabled = !picker.value || draft.moves.length >= 20;
  }
  picker.onchange = updateAddButton;
  moves.oninput = event => {
    const input = event.target;
    if (!input.dataset.time) return;
    draft.moves[+input.closest("fieldset").dataset.index][input.dataset.time] = input.valueAsNumber;
  };
  moves.onclick = event => {
    const button = event.target.closest("button");
    if (!button) return;
    const index = +button.closest("fieldset").dataset.index;
    if (button.hasAttribute("data-remove")) {
      draft.moves.splice(index, 1);
      showMoves();
      (moves.querySelectorAll("[data-remove]")[index] || add).focus();
    } else {
      const next = index + Number(button.dataset.move);
      [draft.moves[index], draft.moves[next]] = [draft.moves[next], draft.moves[index]];
      showMoves();
      const row = moves.querySelector(`[data-index="${next}"]`);
      (row.querySelector(`[data-move="${button.dataset.move}"]:not(:disabled)`) ||
        row.querySelector("[data-move]:not(:disabled)")).focus();
    }
  };
  favorites.onchange = showPicker;
  add.onclick = () => {
    const name = picker.value;
    if (!exerciseCatalog.has(name) || draft.moves.length >= 20 || draft.moves.some(move => move.name === name)) return;
    draft.moves.push({name, work: 30, rest: 15});
    status.textContent = `Added ${name}.`;
    showMoves();
    if (!picker.disabled && draft.moves.length < 20) picker.focus();
    else moves.querySelector("fieldset:last-child [data-remove]").focus();
  };
  form.onsubmit = event => {
    event.preventDefault();
    draft.name = form.elements.name.value.trim();
    if (new Set(draft.moves.map(move => move.name)).size !== draft.moves.length) {
      status.textContent = "Remove repeated exercises before saving.";
      return;
    }
    if (!validCustomRoutine(draft)) {
      status.textContent = "Enter a name and add at least one exercise. Work times must be valid for each movement.";
      return;
    }
    if (historyNamespace !== profile) return sheet.close();
    if (!updateCustom(store => { store.routines[draft.id] = draft; })) {
      status.textContent = "Couldn't save this routine. Check device storage and try again.";
      return;
    }
    saved = true;
    sheet.close();
  };
  sheet.querySelector(".customClose").onclick = () => sheet.close();
  if (id) sheet.querySelector(".customDelete").onclick = () => {
    if (!confirm("Delete this routine? Saved workouts and past sessions stay in Progress.")) return;
    if (historyNamespace !== profile) return sheet.close();
    if (!updateCustom(store => { delete store.routines[id]; })) {
      status.textContent = "Couldn't delete this routine. Check device storage and try again.";
      return;
    }
    saved = true;
    sheet.close();
  };
  sheet.onclose = () => {
    sheet.remove();
    if (saved && historyNamespace === profile && tab === "explore") {
      explore();
      const card = app.querySelector(`.customRoutineCard[data-routine="${draft.id}"]`);
      (card || app.querySelector(".createCustomRoutine"))?.focus();
    }
  };
  showMoves();
  document.body.append(sheet);
  sheet.showModal();
}

function loadCustomSession(id, routine) {
  pause();
  customSession = {id, routine};
  steps = customSchedule(routine);
  removedMs = steps.map(() => 0);
  idx = 0;
  lastWrite = "";
  lastCountdown = -1;
  remaining = steps[0][1];
  pausedMs = timeLeftMs = remaining * 1000;
}

function startCustomRoutine(id) {
  if (!accountsReady || guided) return;
  const routine = customState().routines[id];
  if (!routine) return;
  loadCustomSession(crypto.randomUUID(), routine);
  if (!checkpoint(true)) {
    clearCustomSession();
    return;
  }
  guideStart();
}

function resumeCustomRoutine(id) {
  if (!accountsReady || guided) return;
  const saved = customState().positions[id];
  if (!saved) return render();
  loadCustomSession(id,saved.routine);
  idx = saved.idx;
  remaining = Math.ceil(saved.ms / 1000);
  pausedMs = timeLeftMs = saved.ms;
  removedMs = saved.removed;
  guided = true;
  rememberInstructor();
  document.querySelector("main").inert = true;
  paint();
  if (steps[idx]) prepareResume(false);
}

function clearCustomSession() {
  customSession = null;
  steps = [];
  idx = 0;
  lastWrite = "";
}

function discardCustomRoutine(id) {
  return updateCustom(store => { delete store.positions[id]; });
}

function checkpointCustom(force) {
  const {id, routine} = customSession;
  const stamp = [historyNamespace, id, idx, remaining].join("/");
  if (!force && lastWrite === stamp) return true;
  const ms = !steps[idx] ? 0 : timer ? timeLeftMs : pausedMs || remaining * 1000;
  if (!updateCustom(store => {
    if (store.history.some(item=>item.id===id)) return false;
    store.positions[id] = {routine, idx, ms, removed:removedMs, updated:Date.now()};
  })) return false;
  lastWrite = stamp;
  return true;
}

function finishCustomRoutine() {
  if (!customSession || steps[idx]) return;
  const {id, routine} = customSession;
  const stats = MissionScheduler.summarize(steps, removedMs);
  if (!stats) return;
  if (!updateCustom(store => {
    if (!store.history.some(item=>item.id===id)) {
      store.history.unshift({id, name:routine.name, date:MissionHistory.localDay(), ...stats});
    }
    delete store.positions[id];
  })) {
    document.getElementById("customFinishStatus").textContent = "Couldn't save the workout. Try again.";
    return;
  }
  tab = "progress";
  guideClose();
}

function customProgress() {
  const {positions, history} = customState();
  return {
    saved: Object.entries(positions).sort((a,b)=>b[1].updated-a[1].updated).map(([id, saved])=>{
      const step = customSchedule(saved.routine)[saved.idx];
      return {id, title:saved.routine.name, step:step?.[3] || step?.[0] || "Ready to save"};
    }),
    history,
    resume: resumeCustomRoutine,
    discard: id => {
      if (confirm("Discard this saved custom workout?") && discardCustomRoutine(id)) render();
    }
  };
}
