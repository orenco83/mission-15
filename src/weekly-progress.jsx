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

export function startOfWeek(key) {
  const day = noon(key);
  return shift(day,-((day.getDay()+6)%7));
}

function weekActivity(activity,monday) {
  const dates = Array.from({length:7},(_,i)=>shift(monday,i));
  const days = dates.map(date=>activity[MissionHistory.localDay(date)]);
  return {
    dates,days,
    active:days.filter(Boolean).length,
    workouts:days.reduce((total,day)=>total+(day?.workouts ?? 0),0),
    timed:days.reduce((total,day)=>total+(day?.timed ?? 0),0),
    seconds:days.reduce((total,day)=>total+(day?.seconds ?? 0),0)
  };
}

export function ActivityTrends({activity,today}) {
  const [metric,setMetric] = useState("workouts");
  const monday = startOfWeek(today);
  const rows = [-3,-2,-1,0].map(weeks=>{
    const start = shift(monday,weeks*7);
    return {start,current:weeks===0,...weekActivity(activity,start)};
  });
  const max = Math.max(1,...rows.map(row=>row[metric]));
  return <details className="progressDetail activityTrends">
    <summary>Activity trends</summary>
    {rows.some(row=>row.workouts) ? <>
      <label>Compare the last four weeks
        <select value={metric} onChange={event=>setMetric(event.target.value)}>
          <option value="workouts">Workouts</option>
          <option value="active">Active days</option>
          <option value="seconds">Timer time</option>
        </select>
      </label>
      <dl className="activityTrendList">{rows.map(row=>{
        const missing = metric==="seconds" && !row.timed;
        const value = row[metric];
        const format = row.start.getFullYear()===monday.getFullYear() ? shortDate : fullDate;
        return <div key={MissionHistory.localDay(row.start)}>
          <dt>{row.current?"This week so far":format.format(row.start)}</dt>
          <dd className="activityTrendValue">{missing?"No timer data":metric==="seconds"?duration(value):value}</dd>
          {!missing && <dd className="activityTrendBar" aria-hidden="true">
            <span style={{width:100*value/max+"%"}}/>
          </dd>}
          {metric==="seconds" && row.timed>0 && row.timed<row.workouts &&
            <dd className="activityTrendNote">{row.timed} of {row.workouts} workouts timed</dd>}
        </div>;
      })}</dl>
      <small>{metric==="seconds"?"Weeks start Monday. Timer time includes rest.":"Weeks start Monday."}</small>
    </> : <p>No workouts logged in the last four weeks.</p>}
  </details>;
}

export default function WeeklyProgress({activity,today}) {
  const [selected,setSelected] = useState(null);
  const monday = startOfWeek(selected && selected<today ? selected : today);
  const {dates,days,active,workouts,timed,seconds} = weekActivity(activity,monday);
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
      <div><dt>Active days</dt><dd>{active}</dd></div>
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
