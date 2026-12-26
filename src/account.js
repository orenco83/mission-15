import { initializeApp } from "firebase/app";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, signInWithPopup, GoogleAuthProvider,
  updateProfile, signOut, deleteUser, connectAuthEmulator, reload, getIdToken
} from "firebase/auth";
import {
  getFirestore, doc, getDoc, runTransaction, deleteDoc, connectFirestoreEmulator
} from "firebase/firestore/lite";
import {reconcile,mergePositions} from "./sync.mjs";

// app.js owns the existing workout state. This staging-only adapter changes
// namespaces before any account data is displayed or saved.
const panel = document.querySelector("#accountPanel");
const body = panel.querySelector("#accountBody");
const button = document.querySelector("#accountButton");
const message = document.querySelector("#accountMessage");
const closeButton = document.querySelector("#closeAccount");
const syncConsent = document.querySelector("#syncConsent");
let consentGeneration;
const project = "mission15-staging";
const local = ["localhost","127.0.0.1"].includes(location.hostname);
let auth, database, user, busy = false, autoTimer, generation = 0;
const status = text => { message.textContent = text; };
const namespace = uid => "mission15-account-" + uid;
const baseKey = () => historyNamespace + "-synced";
const syncEnabled = () => {
  try { return !!user?.emailVerified && localStorage.getItem(baseKey()) !== null; }
  catch { return false; }
};
const current = () => user && user.uid === auth.currentUser?.uid && historyNamespace === namespace(user.uid);
const cycle = () => doc(database, "users", user.uid, "cycles", "legacy");
const errorText = {
  "auth/invalid-email":"Check the email address.",
  "auth/weak-password":"Choose a stronger password with at least eight characters.",
  "auth/popup-blocked":"Allow pop-ups for this site and try again.",
  "auth/popup-closed-by-user":"Google sign-in canceled.",
  "auth/invalid-credential":"Check your credentials or reset your password.",
  "auth/too-many-requests":"Too many requests. Please wait before trying again.",
  "auth/network-request-failed":"Check your connection and retry.",
  "auth/requires-recent-login":"Sign out and sign in again before deleting.",
  "auth/operation-not-allowed":"This sign-in provider is not enabled on staging yet.",
  "auth/configuration-not-found":"Firebase sign-in is awaiting setup. Guest workouts still work.",
  "permission-denied":"Cloud access unavailable. Check email verification and staging setup.",
  "unavailable":"Cloud unavailable. Your local changes are still here.",
  "changed":"History changed during sync. Please retry.",
  "auth/email-already-in-use":"Could not register. Try signing in or resetting your password.",
};

function controls(disabled) {
  for (const el of panel.querySelectorAll("button,input")) el.disabled = disabled;
}
async function perform(job) {
  if (busy) return;
  busy = true;
  controls(true);
  status("Working…");
  try {
    await job();
  } catch (error) {
    status(errorText[error.code] || "Could not finish. Check the connection and try again.");
  } finally {
    busy = false;
    controls(false);
  }
}
function action(id, job) {
  body.querySelector("#" + id).onclick = () => perform(job);
}
function switchUser(next) {
  clearTimeout(autoTimer);
  generation++;
  if (syncConsent.open) syncConsent.close("later");
  accountsReady = true;
  document.getElementById("exitSheet")?.close();
  document.querySelector(".routineSheet")?.close();
  document.querySelector(".exerciseSheet[open]")?.close();
  document.querySelector(".customEditor[open]")?.close();
  if (guided) guideClose();
  selectedRoutine=false;
  pause();
  steps = [];
  lighter = false;
  suggestedDate = null;
  idx = 0;
  user = next;
  historyNamespace = user ? namespace(user.uid) : key;
  data = {};
  blocked = false;
  try { data = loadHistory(); } catch { blocked = true; }
  view("today");
  renderAccount();
  status(blocked ? "Local history unavailable. Restore a backup before syncing." : "");
  finishAccountStartup();
  if (syncEnabled()) schedule();
}
function renderAccount(register = false) {
  button.dataset.nickname = user?.displayName || "";
  button.dispatchEvent(new Event("account-name"));
  button.textContent = user?.displayName || (user ? "Account" : "Sign in");
  if (!user) {
    body.innerHTML = `
      <p>Guest workouts stay on this device. Sign in for a separate profile and optional cloud sync.</p>
      <button class="wide" id="google">Continue with Google</button>
      <form id="credentials">
        <label>Email<input required type="email" autocomplete="email" id="email"></label>
        <label>Password<input required type="password" autocomplete="${register ? "new-password":"current-password"}"
          id="password" ${register ? 'minlength="8" placeholder="At least 8 characters"' : ""}></label>
        <button class="primary wide">${register ? "Create account" : "Sign in with email"}</button>
      </form>
      <button id="mode" class="link">${register ? "Already registered? Sign in" : "Create an account"}</button>
      <button id="forgot" class="link">Reset password</button>
      <button id="guest" class="wide">Continue as guest</button>`;
    const email = body.querySelector("#email");
    const password = body.querySelector("#password");
    body.querySelector("#guest").onclick = () => panel.close();
    body.querySelector("#mode").onclick = () => { renderAccount(!register); status(""); };
    action("google", () => signInWithPopup(auth, new GoogleAuthProvider()));
    body.querySelector("form").onsubmit = event => {
      event.preventDefault();
      perform(async () => {
        if (register) {
          const result = await createUserWithEmailAndPassword(auth,email.value.trim(),password.value);
          await sendEmailVerification(result.user);
          status("Open the verification email, then tap Check verification.");
        } else await signInWithEmailAndPassword(auth,email.value.trim(),password.value);
      });
    };
    action("forgot", async () => {
      if (!email.value.trim() || !email.validity.valid) return status("Enter your email first.");
      try { await sendPasswordResetEmail(auth,email.value.trim()); }
      catch (e) { if (e.code !== "auth/user-not-found") throw e; }
      status("If the email is registered, check your inbox for a reset link.");
    });
    return;
  }

  body.innerHTML = `
    <p id="identity"></p>
    <label>Display name<input type="text" id="nickname" autocomplete="nickname" maxlength="40"></label>
    <button class="link" id="profile">Save name</button>
    ${user.emailVerified ? `
      <p>Sync your progress so you can pick up where you left off on another device.</p>
      <button class="primary wide" id="sync">${syncEnabled() ? "Sync now" : "Turn on sync"}</button>
      ${syncEnabled() ? '<button class="link" id="stop">Pause automatic sync</button>' : ""}
    ` : `<p>Verify your email to unlock cloud sync.</p>
      <button id="check">Check verification</button>
      <button class="link" id="resend">Resend email</button>`}
    <button class="wide" id="copyGuest">Copy missing guest sessions</button>
    <p>Sessions stay on this device under your account after sign-out. Export a backup in Progress before clearing site data.</p>
    <button id="logout">Sign out</button>
    <button id="remove" class="link danger">Delete account</button>`;
  body.querySelector("#identity").textContent = user.email;
  const nickname = body.querySelector("#nickname");
  nickname.value = user.displayName || "";
  action("profile", async () => {
    await updateProfile(user,{displayName:nickname.value.trim()});
    renderAccount();
    status("Name saved.");
  });
  if (user.emailVerified) {
    body.querySelector("#sync").onclick = () => {
      if (busy) return;
      if (syncEnabled()) {
        perform(() => sync(true));
      } else {
        consentGeneration = generation;
        syncConsent.returnValue = "";
        syncConsent.showModal();
      }
    };
    if (syncEnabled()) action("stop", () => {
      clearTimeout(autoTimer);
      localStorage.removeItem(baseKey());
      renderAccount();
      status("Automatic sync paused. Cloud history retained.");
    });
  } else {
    action("resend", async () => {
      await sendEmailVerification(user);
      status("Verification email sent.");
    });
    action("check", async () => {
      await reload(user);
      await getIdToken(user,true);
      renderAccount();
      status(user.emailVerified ? "Verified." : "Check your inbox and open the link first.");
    });
  }
  action("copyGuest", () => {
    if (!current() || blocked || !historyStore.unchanged()) return status("Reload before copying.");
    const guest = parseHistory(localStorage.getItem(key) || "{}");
    const {added,next,conflicts} = MissionHistory.preview(data,guest);
    if (!added) return status("No missing guest sessions.");
    if (confirm(`Copy ${added} sessions including any measurements to this account? ${conflicts.length} conflicts stay unchanged. Enabled sync will upload the copies.`) && save(next)) {
      data = next;
      render();
      status("Guest sessions copied. Originals retained.");
    } else status("Nothing copied.");
  });
  action("logout", () => signOut(auth));
  action("remove", async () => {
    if (!current() || !confirm("Delete this account, its cloud history and its local history on this device? Guest data stays.")) return status("Deletion canceled.");
    const uid = user.uid;
    if (Date.now()-Date.parse(user.metadata.lastSignInTime) > 270000)
      return status("Sign out and sign in again before deleting.");
    clearTimeout(autoTimer);
    if (user.emailVerified) await deleteDoc(cycle());
    await deleteUser(user);
    localStorage.removeItem(namespace(uid)+"-timer-v1");
    localStorage.removeItem(namespace(uid)+"-positions-v2");
    localStorage.removeItem(namespace(uid)+"-profile-v1");
    localStorage.removeItem(namespace(uid)+"-coaching-v1");
    localStorage.removeItem(favoritesKey(namespace(uid)));
    localStorage.removeItem(customKey(namespace(uid)));
    localStorage.removeItem(namespace(uid));
    localStorage.removeItem(namespace(uid)+"-synced");
    try { await MissionDB.rollback(namespace(uid)); }
    catch { return status("Account deleted. Clear local site data after backing up guest sessions."); }
    status("Account deleted. Clear site data on other devices.");
  });
}

// Use the owner-only cycle transaction. Strip saved positions before history
// reconciliation so a timer update cannot replace independent rep edits.
function splitCycle(raw) {
  const sessions=parseHistory(raw);
  const positions={};
  for (const [id,session] of Object.entries(sessions)) {
    if (!("positionV2" in session)) continue;
    if (!validPosition(session.positionV2,id)) throw Error("Invalid saved position");
    positions[id]=session.positionV2;
    delete session.positionV2;
  }
  return {sessions,positions};
}
async function sync(manual, consented = false) {
  if (!current() || blocked || !user.emailVerified || !historyStore.unchanged())
    return status("Reload before syncing. Local data has changed.");
  if (!syncEnabled() && !(manual && consented)) return;
  const version = generation;
  const ref = cycle();
  const snapshot = JSON.stringify(data);
  const localPositions=readPositions();
  const positionSnapshot=JSON.stringify(localPositions);
  const check = () => {
    if ((!manual && (timer || preparation || guided || document.querySelector(".profileSheet[open], .customEditor[open], .customRoutineSheet[open], .measurementSheet[open]") || document.activeElement?.matches("input,textarea"))) || positionSnapshot !== JSON.stringify(readPositions()) || version !== generation || !current() || snapshot !== JSON.stringify(data) || !historyStore.unchanged())
      throw Object.assign(new Error(),{code:"changed"});
  };
  const previous = splitCycle(localStorage.getItem(baseKey()) || "{}");
  const docSnap = await getDoc(ref);
  check();
  const revision = docSnap.data()?.revision || 0;
  const raw=docSnap.exists() ? docSnap.data().history : "{}";
  const remote=splitCycle(raw);
  const {result, conflicts} = reconcile(previous.sessions,data,remote.sessions);
  const merged=mergePositions(previous.positions,localPositions,remote.positions);
  if ((conflicts.length || merged.conflicts.length) && !manual) return status("Sync needs review. Open Account and tap Sync now.");
  for (const id of conflicts) {
    const [w,d] = id.split("-");
    const choice = prompt(`Week ${w} ${days[d]} changed on both devices. Type LOCAL to keep this device or CLOUD to keep the cloud session. Cancel to leave both unchanged.`);
    if (choice?.toUpperCase() === "LOCAL") result[id] = data[id];
    else if (choice?.toUpperCase() !== "CLOUD") return status("Sync canceled.");
  }
  for (const id of merged.conflicts) {
    const [w,d]=id.split("-");
    const describe=s=>s ? positionInfo(s).detail : "no saved timer";
    const answer=prompt(`Week ${w} ${focus[d]} timer changed on both devices. Type LOCAL for ${describe(localPositions[id])} or CLOUD for ${describe(remote.positions[id])}. Cancel keeps both unchanged.`);
    if (answer?.toUpperCase()==="LOCAL") continue;
    if (answer?.toUpperCase()!=="CLOUD") return status("Sync canceled.");
    if (remote.positions[id]) merged.positions[id]=remote.positions[id];
    else delete merged.positions[id];
  }
  const combined={...result};
  for (const [id,positionV2] of Object.entries(merged.positions))
    combined[id]={...(combined[id]||{results:{},done:false}),positionV2};
  const history=JSON.stringify(combined);
  if (history !== raw) {
    await runTransaction(database, async tx => {
      const latest = await tx.get(ref);
      check();
      if ((latest.data()?.revision || 0) !== revision) throw Object.assign(new Error(),{code:"changed"});
      tx.set(ref,{revision:revision+1,history});
    });
  }
  check();
  historyStore.write(result);
  localStorage.setItem(positionsKey(),JSON.stringify(merged.positions));
  localStorage.setItem(baseKey(),history);
  if (steps[idx] && JSON.stringify(localPositions[slotId()])!==JSON.stringify(merged.positions[slotId()])) {
    steps=[];idx=0;selectedRoutine=false;
  }
  data = result;
  render();
  renderAccount();
  status("Synced just now.");
}
function schedule() {
  clearTimeout(autoTimer);
  if (!syncEnabled()) return;
  autoTimer = setTimeout(() => {
    if (busy || timer || preparation || guided || document.querySelector(".profileSheet[open], .customEditor[open], .customRoutineSheet[open], .measurementSheet[open]") || panel.open || document.hidden ||
        document.activeElement?.matches("input,textarea")) return schedule();
    perform(() => sync(false));
  }, 2500);
}

async function init() {
  let config = {projectId:"demo-mission15",apiKey:"demo-key",authDomain:"localhost"};
  if (!local) {
    // Firebase's public Hosting settings are safe to reuse on offline launches.
    const cache = "mission15-public-settings";
    try {
      config = await fetch("/__/firebase/init.json", {signal:AbortSignal.timeout(8000)})
        .then(response => response.json());
    } catch {
      config = JSON.parse(localStorage.getItem(cache));
    }
    // The authorized app origin and Google OAuth callback host are distinct.
    if (config?.projectId !== project || config.authDomain !== project + ".firebaseapp.com" ||
        !["mission15-staging.web.app","staging.mission15.wiztch.com"].includes(location.hostname)) throw new Error("Unexpected staging config");
    try { localStorage.setItem(cache,JSON.stringify(config)); } catch {}
  }
  const firebase = initializeApp(config);
  auth = getAuth(firebase);
  database = getFirestore(firebase);
  if (local) {
    connectAuthEmulator(auth,"http://127.0.0.1:9099",{disableWarnings:true});
    connectFirestoreEmulator(database,"127.0.0.1",8080);
  }
  onAuthStateChanged(auth,next => {
    if (!guestStartupSelected && (user?.uid !== next?.uid || user === undefined)) switchUser(next);
  });
  window.addEventListener("mission-saved",schedule);
  window.addEventListener("online",schedule);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) schedule(); });
}
button.onclick = () => {
  if (guestStartupSelected) return location.reload();
  if (timer || preparation) return alert("Pause your workout first.");
  if (steps[idx] && !confirm("Your paused workout is saved to this profile. Continue to your account?")) return;
  panel.showModal();
};
closeButton.onclick = () => panel.close();
syncConsent.addEventListener("close", () => {
  if (consentGeneration !== generation || !panel.open) return;
  if (syncConsent.returnValue === "enable") perform(() => sync(true, true));
  else status("Sync is off. You can still save workouts on this device.");
});
panel.addEventListener("close", () => {
  if (!user && auth) renderAccount();
});
panel.oncancel = event => { if (busy) event.preventDefault(); };
status("Connecting…");
init().catch(() => {
  if (accountsReady) return;
  document.getElementById("accountStartupMessage").textContent =
    "We couldn’t open your account. Retry or continue as a guest.";
  document.getElementById("accountStartupActions").hidden = false;
});
