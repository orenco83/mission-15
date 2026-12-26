import React, {useEffect, useRef, useState} from "react";
import Coaching from "./coaching";

const goals = ["Build consistency", "Get stronger", "Improve mobility", "Feel more energized"];
const levels = ["Just starting", "Returning", "Experienced"];
const avatars = ["Summit", "Ocean", "Sunrise", "Forest"];
const choices = {goal:goals, level:levels, avatar:avatars};
const defaults = {name:"", goal:goals[0], level:levels[0], avatar:avatars[0], target:3, preferred:[]};
function readProfile(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (value?.skipped) return {skipped:true};
    if (typeof value?.name === "string" && value.name.length <= 32 &&
        Number.isInteger(value.target) && value.target >= 1 && value.target <= 7 &&
        Object.entries(choices).every(([field,list])=>list.includes(value[field]))) {
      const preferred = Array.isArray(value.preferred) ?
        value.preferred.filter(i=>Number.isInteger(i) && i>=0 && i<7) : [];
      return {...value,preferred};
    }
  } catch {}
  return null;
}

export function dailyPick(key,week,history) {
  const profile=readProfile(key);
  if (!profile?.goal) return;
  const today=MissionHistory.localDay();
  const {picks,hard,easier,trainedToday}=MissionScheduler.recommend(profile,week,history,today);
  if (trainedToday || !picks.length) return;
  const dates=MissionScheduler.trainingDates(today,profile.preferred,picks.length,hard);
  if (dates.length && dates[0]!==today) return;
  return {day:picks[0],lighter:easier && week>2 && picks[0]!==6};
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

function Suggestions({profile,week,history,focus,days,choose}) {
  const [today,setToday] = useState(()=>MissionHistory.localDay());
  const [,refresh] = useState(0);
  useEffect(()=>{
    const update = () => {
      setToday(MissionHistory.localDay());
      refresh(n=>n+1);
    };
    window.addEventListener("mission-saved",update);
    document.addEventListener("visibilitychange",update);
    const id=setInterval(()=>setToday(MissionHistory.localDay()),60000);
    return ()=>{
      window.removeEventListener("mission-saved",update);
      document.removeEventListener("visibilitychange",update);
      clearInterval(id);
    };
  },[]);
  const {picks,hard,easier,trainedToday} = MissionScheduler.recommend(profile,week,history,today);
  const dates = MissionScheduler.trainingDates(today,profile.preferred,picks.length,trainedToday || hard);
  const [first] = picks;
  const standard = MissionScheduler.workSeconds(week);
  const headline = !picks.length ? "Weekly goal met" :
    trainedToday || hard || (dates.length && dates[0]!==today) ? "Next time · "+focus[first] : "For you · "+focus[first];
  return <details className="suggestions">
    <summary>{headline}</summary>
    {!picks.length ? <p>You reached your Week {week} target. Take time to recover.</p> : <>
      <p>{hard ? "A recent workout has an effort rating of 8/10 or higher. Rest is a good option." :
        trainedToday ? "You’ve already trained today. Save these ideas for your next session." :
        "Based on your goal and experience, here’s a suggested order for Week "+week+"."}</p>
      <small>{profile.goal} · {profile.level} · {picks.length} left</small>
      {dates.length>0 && <small>Suggested dates roll forward on your preferred days.</small>}
      {picks.map((d,i)=>{
        const light = d!==6 && easier && standard>30;
        const work = light ? 30 : standard;
        const date = dates[i] && new Date(dates[i]+"T12:00:00").toLocaleDateString("en-US",
          {weekday:"short",month:"short",day:"numeric"});
        return <button key={d} onClick={()=>choose(week,d,light,date)}>
          <span>{focus[d]}
            {date && <small><time dateTime={dates[i]}>{date}</time> · {days[d]} routine</small>}
            <small>{!date && days[d]+" · "}{d===6?"Gentle recovery":
              (light?"Lighter · ":"")+work+"s work / "+(60-work)+"s rest"}</small>
          </span>
          <span>Preview ›</span>
        </button>;
      })}
      <small>Choose any day or rest. Previewing won’t start the timer.</small>
    </>}
  </details>;
}

export function Home({streak,profilePage,history,focus,previewTraining,storageKey,coachingKey,customHistory, week, day, days, done, choose, measurements, settings}) {
  const [saved,setSaved] = useState(()=>readProfile(storageKey));
  const [coaching,setCoaching] = useState(()=>{
    try { return localStorage.getItem(coachingKey)==="on"; }
    catch { return false; }
  });
  const [coachingError,setCoachingError] = useState("");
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
  const now = new Date();
  const todayIndex = (now.getDay()+6)%7;
  const hour = now.getHours();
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
  function toggleCoaching() {
    try {
      if (coaching) localStorage.removeItem(coachingKey);
      else localStorage.setItem(coachingKey,"on");
    } catch {
      setCoachingError("Couldn’t save your coaching preference on this device.");
      return;
    }
    setCoaching(!coaching);
    setCoachingError("");
  }
  function select(label,field,options) {
    return <label>{label}<select value={draft[field]} onChange={e=>setDraft({...draft,[field]:e.target.value})}>
      {options.map(option=><option key={option}>{option}</option>)}
    </select></label>;
  }
  return <>
    {profilePage?<><h2>Profile</h2>
      <div className="row identity">
        <button className="portrait" aria-label="Edit avatar" onClick={open}><Avatar name={profile?.avatar || avatars[0]}/></button>
        <h3>{name || "Your profile"}</h3><button className="text" onClick={open}>Edit</button>
      </div>
      <h3>My training</h3>
      <section className="preferences">
        {[["Goal",profile?.goal],["Experience",profile?.level],["Weekly target",profile && target+(target===1?" day":" days")]].map(([label,value])=>
          <button key={label} onClick={open}>{label}<small>{value || "Set up"} ›</small></button>)}
        <button type="button" role="switch" aria-label="Coaching" aria-checked={coaching}
          aria-describedby="coachingPreference" onClick={toggleCoaching}>Coaching <small>{coaching?"On":"Off"}</small></button>
        <p id="coachingPreference">Show tips on Home based on your workout logs and training preferences.</p>
        {coachingError && <p role="alert">{coachingError}</p>}
      </section>
      <h3>Preferences</h3>
      <section className="preferences">
        <button onClick={settings}>Voice &amp; demonstrations <small>Settings ›</small></button>
        <button onClick={measurements}>Measurements <small>Week {week} ›</small></button>
        {account && <button onClick={()=>account.click()}>Account <small>{account.textContent} ›</small></button>}
      </section>
    </>:<>
    <div className="row welcome">
      <div><h2>{greeting}{name?", "+name:""}</h2>
        {account && streak>0 && <small className="streakLabel">{streak} day streak</small>}
        <small>{profile?profile.goal+" · "+profile.level:"Ready for your 15 minutes?"}</small>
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
    <div className="days" role="group" aria-label="This calendar week">
      {days.map((name,index)=>{
        const date = new Date(now.getFullYear(),now.getMonth(),now.getDate()-todayIndex+index,12);
        const dateLabel = date.toLocaleDateString(undefined,{month:"long",day:"numeric"});
        return <button key={name} aria-label={name} aria-pressed={day===index}
          aria-current={todayIndex===index?"date":undefined}
          aria-description={dateLabel+(done[index]?", workout complete":", workout incomplete")}
          onClick={()=>choose(week,index)}>
          {name.slice(0,3)}
          <time dateTime={MissionHistory.localDay(date)} aria-hidden="true">
            {date.getDate()}{done[index] && <span className="dayCheck">✓</span>}
          </time>
        </button>;
      })}
    </div>
    {profile && <Suggestions profile={profile} week={week} history={history} focus={focus} days={days} choose={previewTraining}/>}
    {coaching && <Coaching history={history} customHistory={customHistory} preferences={profile}/>}
    </>}
    <dialog className="profileSheet" aria-labelledby="profileHeading" ref={dialog}>
      <div className="row"><h2 id="profileHeading">{profile?"Your profile":"Make it yours"}</h2>
        <button onClick={()=>dialog.current.close()}>Cancel</button></div>
      <p>Get weekly suggestions based on your goal, experience and recent effort. Your preferences stay on this device.</p>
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
        <details className="trainingDays">
          <summary>Preferred days · {draft.preferred.length || "Flexible"}</summary>
          <p>Choose days for suggested dates. Leave all clear for a flexible routine.</p>
          <div>{days.map((d,i)=>{
            const selected=draft.preferred.includes(i);
            return <button type="button" key={d} aria-label={"Train on "+d} aria-pressed={selected}
              onClick={()=>setDraft({...draft,preferred:selected ? draft.preferred.filter(n=>n!==i) : [...draft.preferred,i]})}>{d.slice(0,3)}</button>;
          })}</div>
        </details>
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
