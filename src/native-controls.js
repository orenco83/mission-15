import {Capacitor} from "@capacitor/core";
import {App} from "@capacitor/app";
import {Haptics, ImpactStyle} from "@capacitor/haptics";
import {KeepAwake} from "@capacitor-community/keep-awake";
import {LocalNotifications} from "@capacitor/local-notifications";

const hapticsKey = "mission15-native-haptics-v1";
const awakeKey = "mission15-native-awake-v1";
const reminderBase = 1500;

function reminderClock(schedule) {
  const {hour,minute} = schedule?.on || {};
  if (!Number.isInteger(hour) || hour<0 || hour>23 || !Number.isInteger(minute) || minute<0 || minute>59) return "";
  return [hour,minute].map(value=>String(value).padStart(2,"0")).join(":");
}

function setupReminders() {
  const details = document.getElementById("nativeReminders");
  const form = document.getElementById("nativeReminderForm");
  const status = document.getElementById("nativeReminderStatus");
  const time = form.elements.time;
  const weekdays = [...form.querySelectorAll("[name=day]")];
  const buttons = [...form.querySelectorAll("button")];
  let busy = false;

  async function pending() {
    const {notifications} = await LocalNotifications.getPending();
    return notifications.filter(({id})=>Number.isInteger(id) && id>reminderBase && id<=reminderBase+7);
  }

  function display(notifications, updateFields) {
    const times = new Set(notifications.map(item=>reminderClock(item.schedule)));
    if (updateFields) {
      for (const input of weekdays) input.checked = notifications.some(item=>item.id===reminderBase+Number(input.value));
      time.value = times.size===1 ? [...times][0] : notifications.length ? "" : "18:00";
    }
    if (!notifications.length) return "Reminders are off.";
    if (times.size!==1 || times.has("")) return "Reminders are scheduled. Choose a time to update them.";
    return `${notifications.length} weekly ${notifications.length===1?"reminder":"reminders"} scheduled.`;
  }

  async function change(action) {
    if (busy) return;
    busy = true;
    for (const button of buttons) button.disabled = true;
    try {
      status.textContent = await action();
    } catch {
      try { status.textContent = "Couldn’t finish. " + display(await pending(),true); }
      catch { status.textContent = "Couldn’t check reminders. Try again."; }
    } finally {
      busy = false;
      for (const button of buttons) button.disabled = false;
    }
  }

  details.addEventListener("toggle",()=>{
    if (details.open) change(async()=>{
      const summary = display(await pending(),true);
      const {display:permission} = await LocalNotifications.checkPermissions();
      return permission==="denied" ? "Notifications are blocked. Allow them in your device settings." : summary;
    });
  });
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const selected = weekdays.filter(input=>input.checked).map(input=>Number(input.value));
    if (!selected.length) {
      status.textContent = "Choose at least one reminder day.";
      weekdays[0].focus();
      return;
    }
    const [hour,minute] = time.value.split(":").map(Number);
    change(async()=>{
      const current = await LocalNotifications.checkPermissions();
      const permission = current.display.startsWith("prompt") ? await LocalNotifications.requestPermissions() : current;
      if (permission.display!=="granted") {
        return "Allow Mission 15 notifications in your device settings to save reminders.";
      }
      const notifications = selected.map(weekday=>({
        id:reminderBase+weekday,
        title:"Mission 15",
        body:"If today works for you, take 15 minutes to move.",
        isExactNotification:false,
        schedule:{on:{weekday,hour,minute},repeats:true}
      }));
      const old = await pending();
      await LocalNotifications.schedule({notifications});
      const removed = old.filter(item=>!notifications.some(next=>next.id===item.id));
      if (removed.length) await LocalNotifications.cancel({notifications:removed.map(({id})=>({id}))});
      const saved = await pending();
      if (saved.length!==notifications.length || notifications.some(item=>!saved.some(next=>
        item.id===next.id && reminderClock(item.schedule)===reminderClock(next.schedule)))) {
        return "Couldn’t confirm all reminders. " + display(saved,true);
      }
      return display(saved,false);
    });
  });
  document.getElementById("nativeCancelReminders").addEventListener("click",()=>change(async()=>{
    const notifications = await pending();
    if (notifications.length) await LocalNotifications.cancel({notifications:notifications.map(({id})=>({id}))});
    const remaining = await pending();
    return (remaining.length?"Couldn’t turn off every reminder. ":"") + display(remaining,true);
  }));
}

function setupWorkoutControls() {
  const haptics = document.getElementById("nativeHaptics");
  const awake = document.getElementById("nativeAwake");
  const status = document.getElementById("nativeWorkoutStatus");
  for (const [input,key] of [[haptics,hapticsKey],[awake,awakeKey]]) {
    try { input.checked = localStorage.getItem(key)==="on"; } catch {}
    input.addEventListener("change",()=>{
      try {
        localStorage.setItem(key,input.checked?"on":"off");
        status.textContent = "";
      } catch {
        input.checked = !input.checked;
        status.textContent = "Couldn’t save this setting.";
      }
      refreshWake();
    });
  }

  let running = false, foreground = true, applied = false, updating = false;
  const wantAwake = ()=>awake.checked && running && foreground && !document.hidden;
  async function refreshWake() {
    if (updating || applied===wantAwake()) return;
    updating = true;
    try {
      while (applied!==wantAwake()) {
        const next = wantAwake();
        await (next ? KeepAwake.keepAwake() : KeepAwake.allowSleep());
        applied = next;
      }
    } catch {
      status.textContent = "Couldn’t change the screen wake setting.";
    } finally {
      updating = false;
    }
  }

  globalThis.MissionDevice = {
    setRunning(next) {
      if (next===running) return;
      running = next;
      refreshWake();
    },
    cue() {
      if (haptics.checked && foreground && !document.hidden) {
        Haptics.impact({style:ImpactStyle.Light}).catch(()=>{});
      }
    }
  };
  document.addEventListener("visibilitychange",refreshWake);
  App.addListener("appStateChange",({isActive})=>{
    foreground = isActive;
    if (!foreground) globalThis.pause();
    refreshWake();
  }).catch(()=>{});
}

if (Capacitor.isNativePlatform()) {
  document.getElementById("nativeControls").hidden = false;
  setupWorkoutControls();
  setupReminders();
}
