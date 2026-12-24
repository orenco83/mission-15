import React, {useState} from "react";

const shortDate = new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric"});
const fullDate = new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric"});
const weekday = new Intl.DateTimeFormat("en-US",{weekday:"short"});
const noon = key => new Date(key+"T12:00:00");
function shift(date,days) {
  const moved = new Date(date);
  moved.setDate(moved.getDate()+days);
  return moved;
}

function duration(seconds) {
  const hours = Math.floor(seconds/3600);
  const minutes = Math.floor(seconds/60)%60;
  const remainder = seconds%60;
  return [hours && hours+"h",minutes && minutes+"m",remainder && remainder+"s"]
    .filter(Boolean).join(" ") || "0s";
}

export default function WeeklyProgress({data,history,today}) {
  const [selected,setSelected] = useState(null);
  const anchor = noon(selected && selected<today ? selected : today);
  const monday = shift(anchor,-((anchor.getDay()+6)%7));
  const dates = Array.from({length:7},(_,i)=>shift(monday,i));
  const activity = MissionHistory.dailyActivity(data,history,today);
  const days = dates.map(date=>activity[MissionHistory.localDay(date)]);
  const workouts = days.reduce((total,day)=>total+(day?.workouts ?? 0),0);
  const timed = days.reduce((total,day)=>total+(day?.timed ?? 0),0);
  const seconds = days.reduce((total,day)=>total+(day?.seconds ?? 0),0);
  const start = MissionHistory.localDay(monday);
  const next = MissionHistory.localDay(shift(monday,7));
  const current = next>today;
  const nextIsCurrent = MissionHistory.localDay(shift(monday,14))>today;
  const range = monday.getFullYear()===dates[6].getFullYear() ? shortDate : fullDate;
  return <section className="weeklyProgress" aria-labelledby="weeklyProgressTitle">
    <h3 id="weeklyProgressTitle">Weekly summary</h3>
    <div className="row weeklyNav">
      <button aria-label="Previous week" disabled={!Object.keys(activity).some(day=>day<start)}
        onClick={()=>setSelected(MissionHistory.localDay(shift(monday,-7)))}>‹</button>
      <div aria-live="polite">
        <strong>{current ? "This week" : "Past week"}</strong>
        <small>{range.format(monday)} – {fullDate.format(dates[6])}</small>
      </div>
      <button aria-label="Next week" disabled={current}
        onClick={()=>setSelected(nextIsCurrent ? null : next)}>›</button>
    </div>
    <dl className="weeklyStats">
      <div><dt>Workouts</dt><dd>{workouts}</dd></div>
      <div><dt>Active days</dt><dd>{days.filter(Boolean).length}</dd></div>
      <div><dt>Timer time</dt><dd>{timed ? duration(seconds) : "—"}</dd></div>
    </dl>
    <ul className="weeklyDays" aria-label="Workouts by day">
      {dates.map((date,i)=>{
        const count = days[i]?.workouts ?? 0;
        return <li key={i} className={count?"weeklyDayActive":undefined}>
          <span className="weeklyDayLabel">{weekday.format(date)}</span>
          <span className="weeklyDayCount" aria-hidden="true">{count || "–"}</span>
          <span className="weeklyDayScreenReader">{count ? `${count} workout${count===1?"":"s"}` : "No workouts logged"}</span>
        </li>;
      })}
    </ul>
    <small>{workouts===0 ? "No workouts logged this week." : timed===0 ?
      "These workouts have no saved timer time." : timed===workouts ? "Timer time includes rest." :
      `Timer time includes rest and comes from ${timed} of ${workouts} logged ${workouts===1?"workout":"workouts"}.`}</small>
  </section>;
}
