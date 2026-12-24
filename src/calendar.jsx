import React, {useEffect, useState} from "react";

const dateLabel = date => date.toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"});
const noon = key => new Date(key+"T12:00:00");
const milestones = [3,7,14,30,60,100];

export function useLocalToday() {
  const [today,setToday] = useState(()=>MissionHistory.localDay());
  useEffect(()=>{
    let timeout;
    function refresh() {
      clearTimeout(timeout);
      const now = new Date();
      setToday(MissionHistory.localDay(now));
      const midnight = new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
      timeout = setTimeout(refresh,midnight-now+100);
    }
    refresh();
    document.addEventListener("visibilitychange",refresh);
    window.addEventListener("focus",refresh);
    return ()=>{
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange",refresh);
      window.removeEventListener("focus",refresh);
    };
  },[]);
  return today;
}

export default function Calendar({data,days,focus,today}) {
  const [selection,select] = useState(null);
  const {current,best,sessions,undated} = MissionHistory.consistency(data,today);
  const selected = selection || today;
  const date = noon(selected);
  const month = date.getMonth(), year = date.getFullYear();
  const at = (offset,d=1)=>new Date(year,month+offset,d,12);
  const keys = Array.from({length:at(1,0).getDate()},(_,i)=>MissionHistory.localDay(at(0,i+1)));
  const total = keys.filter(key=>sessions[key] && key<=today).length;
  const next = milestones.find(n=>n>best);
  const earned = milestones.filter(n=>n<=best).pop();
  const change = offset => select(MissionHistory.localDay(at(offset)));
  return <section className="calendar" aria-label="Workout calendar">
    <div className="streak">
      <div>Current streak<strong>{current} {current===1?"day":"days"}</strong></div>
      <div>Best streak<strong>{best} {best===1?"day":"days"}</strong></div>
    </div>
    <p>{earned ? earned+"-day milestone earned" : "Build your first streak"}
      {next && " · Next goal "+next+" days"}</p>
    <div className="row">
      <button aria-label="Previous month" onClick={()=>change(-1)}>‹</button>
      <h3 aria-live="polite">{date.toLocaleDateString("en-US",{month:"long",year:"numeric"})}</h3>
      <button aria-label="Next month" disabled={selected.slice(0,7)>=today.slice(0,7)} onClick={()=>change(1)}>›</button>
    </div>
    <div className="month">
      {days.map(d=><span key={d}>{d.slice(0,2)}</span>)}
      {keys.map((key,i)=>{
        const n=sessions[key]?.length || 0;
        return <button key={key} style={i===0?{gridColumnStart:(at(0).getDay()+6)%7+1}:undefined}
          disabled={key>today} className={n?"trained":""} aria-current={key===today?"date":undefined}
          aria-label={dateLabel(noon(key))+" · "+n+" "+(n===1?"mission":"missions")}
          aria-pressed={selected===key} onClick={()=>select(key)}>{i+1}{n>0 && <i/>}</button>;
      })}
    </div>
    <div className="row"><b>{total} active {total===1?"day":"days"}</b>
      <button className="text" onClick={()=>select(null)}>Today</button></div>
    <div className="dayLog" aria-live="polite">
      <strong>{dateLabel(date)}</strong>
      {sessions[selected]?.map(id=><p key={id}>{focus[id[2]]} · Week {id[0]} · {days[id[2]]}</p>) ||
        <p>No workouts logged.</p>}
    </div>
    <small>Each local day counts once. Your streak continues if you trained today or yesterday.</small>
    {undated>0 && <small>{undated} undated {undated===1?"mission":"missions"} included in program totals only.</small>}
  </section>;
}
