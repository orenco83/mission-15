import React, {useEffect, useRef, useState} from "react";

const goals = ["Build consistency", "Get stronger", "Improve mobility", "Feel more energized"];
const levels = ["Just starting", "Returning", "Experienced"];
const avatars = ["Summit", "Ocean", "Sunrise", "Forest"];
const choices = {goal:goals, level:levels, avatar:avatars};
const defaults = {name:"", goal:goals[0], level:levels[0], avatar:avatars[0], target:3};
function readProfile(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (value?.skipped) return {skipped:true};
    if (typeof value?.name === "string" && value.name.length <= 32 &&
        Number.isInteger(value.target) && value.target >= 1 && value.target <= 7 &&
        Object.entries(choices).every(([field,list])=>list.includes(value[field]))) return value;
  } catch {}
  return null;
}

function Avatar({name}) {
  const i = avatars.indexOf(name);
  return <svg viewBox="0 0 56 56" aria-hidden="true">
    <rect width="56" height="56" fill={["#f9dfbb","#bce7ec","#ffe4ca","#d6ebcf"][i]}/>
    <circle cx={i===2?28:36} cy={i===2?30:18} r={i===2?16:9} fill="#ff9565"/>
    <path fill="#67afa0" d={[
      "M0 42L19 13L34 35L45 24L56 40V56H0Z",
      "M0 28Q12 18 28 28T56 28V56H0Z",
      "M0 33H56V56H0Z",
      "M0 45L15 14L30 45L42 20L56 44V56H0Z"
    ][i]}/>
    <path fill="#105953" d={i===3?"M0 46H12L28 10L44 46H56V56H0Z":"M0 34Q12 45 30 36T56 34V56H0Z"}/>
  </svg>;
}

export function Home({storageKey, week, day, days, done, choose, measurements, settings}) {
  const [saved,setSaved] = useState(()=>readProfile(storageKey));
  const [draft,setDraft] = useState(defaults);
  const [error,setError] = useState("");
  const dialog = useRef(null);
  const account = document.getElementById("accountButton");
  const [nickname,setNickname] = useState(account?.dataset.nickname);
  useEffect(()=>{
    if (!account) return;
    const refresh = ()=>setNickname(account.dataset.nickname);
    account.addEventListener("account-name",refresh);
    return ()=>account.removeEventListener("account-name",refresh);
  },[account]);
  const profile = saved?.goal ? saved : null;
  const name = profile?.name || nickname?.trim().split(/\s+/)[0];
  const hour = new Date().getHours();
  const greeting = hour<12?"Good morning":hour<18?"Good afternoon":"Good evening";
  const count = done.filter(Boolean).length;
  const target = profile?.target || 7;
  function open() {
    setDraft(profile || defaults);
    setError("");
    dialog.current.showModal();
    dialog.current.scrollTop=0;
  }
  function persist(value) {
    try {
      localStorage.setItem(storageKey,JSON.stringify(value));
    } catch {
      setError("Couldn’t save on this device. You can still start your workout.");
      return;
    }
    setSaved(value);
    setError("");
    dialog.current.close();
  }
  function select(label,field,options) {
    return <label>{label}<select value={draft[field]} onChange={e=>setDraft({...draft,[field]:e.target.value})}>
      {options.map(option=><option key={option}>{option}</option>)}
    </select></label>;
  }
  return <>
    <div className="row welcome">
      <div><h2>{greeting}{name?", "+name:""}</h2>
        {profile && <small>{profile.goal} · {profile.level}</small>}
      </div>
      <button className="portrait" aria-label="Your profile" onClick={open}><Avatar name={profile?.avatar || avatars[0]}/></button>
    </div>
    {!saved && <div className="row invitation">
      <button onClick={open}>Personalize your week ›</button>
      <button onClick={()=>persist({skipped:true})}>Skip</button>
    </div>}
    {error && <p role="alert">{error}</p>}
    <div className="row week">
      <select aria-label="Week" value={week} onChange={e=>choose(+e.target.value,day)}>
        {Array.from({length:8},(_,i)=><option key={i} value={i+1}>Week {i+1}</option>)}
      </select>
      <span>{profile ? (count>=target ? "Goal met · "+count+" complete" : count+" of "+target+" planned") : count+" of 7 complete"}</span>
    </div>
    <progress aria-label="Weekly progress" max={target} value={Math.min(count,target)}/>
    <div className="days">{days.map((d,i)=><button key={d} aria-label={d} aria-pressed={day===i}
      aria-description={done[i]?"Complete":"Incomplete"} onClick={()=>choose(week,i)}>{d.slice(0,3)}<i>{done[i]?"✓":""}</i></button>)}</div>
    <dialog className="profileSheet" aria-labelledby="profileHeading" ref={dialog}>
      <div className="row"><h2 id="profileHeading">{profile?"Your profile":"Make it yours"}</h2>
        <button onClick={()=>dialog.current.close()}>Cancel</button></div>
      <p>Personalize your dashboard on this device. Your workout plan stays the same.</p>
      <form onSubmit={e=>{e.preventDefault();persist({...draft,name:draft.name.trim()})}}>
        <fieldset><legend>Choose an avatar</legend><div className="row">
          {avatars.map(a=><button key={a} type="button" className="portrait" aria-label={a} aria-pressed={draft.avatar===a}
            onClick={()=>setDraft({...draft,avatar:a})}><Avatar name={a}/></button>)}
        </div></fieldset>
        <label>Greeting name (optional)<input maxLength={32} value={draft.name} placeholder={nickname || "First name"}
          onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
        {select("Fitness goal","goal",goals)}
        <div className="profileOptions">
          {select("Experience","level",levels)}
          <label>Weekly target<select value={draft.target} onChange={e=>setDraft({...draft,target:+e.target.value})}>
            {days.map((d,i)=><option key={d} value={i+1}>{i+1} {i?"days":"day"}</option>)}
          </select></label>
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="primary">Save profile</button>
      </form>
      <p>Save changes before leaving. Measurements stay with workout history and sync if enabled.</p>
      <button className="destination" onClick={()=>{dialog.current.close();measurements()}}>Edit measurements · Week {week} ›</button>
      <button className="destination" onClick={()=>{dialog.current.close();account?account.click():settings()}}>
        {account?"Account settings":"Workout settings"} ›</button>
    </dialog>
  </>;
}
