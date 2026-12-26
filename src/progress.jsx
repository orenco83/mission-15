import Calendar, {useLocalToday} from "./calendar";
import WeeklyProgress, {ActivityTrends} from "./weekly-progress";
import React, {useRef, useState} from "react";
import {createRoot} from "react-dom/client";
import {flushSync} from "react-dom";

const weeks = Array.from({length:8}, (_,i)=>i+1);
const fields = [
  ["weight","Weight","lb"], ["fat","Body fat","%"], ["waist","Waist","in"]
];

function Graph({values,unit}) {
  const valid = values.filter(Number.isFinite);
  if (!valid.length) return <p>No measurements yet.</p>;
  let lo = Math.min(...valid), hi = Math.max(...valid);
  if (lo === hi) { lo--; hi++; }
  const points = values.map((v,i)=>Number.isFinite(v) ?
    [30+i*37,110-(v-lo)/(hi-lo)*85] : null);
  return <>
    <svg role="img" aria-label="Weekly trend" viewBox="0 0 320 145">
      <path d="M30 15V115H300" stroke="#627154" fill="none"/>
      {points.map((p,i)=>p && <g key={i}>
        {points[i-1] && <path d={`M${points[i-1]} L${p}`} stroke="#549e97" strokeWidth="2"/>}
        <circle cx={p[0]} cy={p[1]} r="4" fill="#08766d"/>
        <text x={p[0]} y={p[1]-8} fill="#173734" fontSize="10" textAnchor="middle">{values[i].toFixed(1)}</text>
      </g>)}
      {weeks.map((w,i)=><text key={w} x={30+i*37} y="135" fill="#516c68" fontSize="10" textAnchor="middle">W{w}</text>)}
    </svg>{unit && <small>{unit}</small>}
  </>;
}

function Records({data,plan,validResult}) {
  const [selected,setSelected] = useState("");
  const records = ["Push-ups","Forearm plank","Bodyweight squats"].flatMap(name=>{
    const values = [];
    for (const w of weeks) plan.slice(0,6).forEach((moves,d)=>{
      const index=moves.findIndex(([n])=>name===n);
      if (index<0) return;
      for (const round of [0,1]) {
        const v=data[w+"-"+d]?.results?.[index+"-"+round];
        if (validResult(v)) values.push(+v);
      }
    });
    return values.length ? [[name,Math.max(...values)+(name==="Forearm plank"?" sec":" reps")]] : [];
  });
  const pairs=Object.values(data).flatMap(r=>Object.values(r.sides || {})).filter(pair=>Object.keys(pair).length);
  const complete=pairs.filter(pair=>pair.Left!=null && pair.Right!=null).length;

  function roundResults(day,name,combine) {
    const index=plan[day].findIndex(([exercise])=>exercise===name);
    return weeks.map(w=>{
      const results=data[w+"-"+day]?.results || {};
      const values=[results[index+"-0"],results[index+"-1"]];
      return values.every(validResult) ? combine(...values.map(Number)) : null;
    });
  }
  const trends = [
    ["Monday push-ups","Total reps across both rounds",roundResults(0,"Push-ups",(a,b)=>a+b)],
    ["Monday forearm plank","Longest hold in seconds",roundResults(0,"Forearm plank",Math.max)],
    ["Wednesday squats","Total reps across both rounds",roundResults(2,"Bodyweight squats",(a,b)=>a+b)]
  ].filter(([, ,values])=>values.some(Number.isFinite));
  const trend=trends.find(([name])=>name===selected) || trends[0];
  return <details className="progressDetail exerciseRecords">
    <summary>Exercise records</summary>
    {!records.length && !pairs.length && <p>Log reps or holds during a workout to see your records here.</p>}
    {records.length>0 && <>
      <h3>Best single round</h3>
      <dl className="progressRecordList">{records.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    </>}
    {pairs.length>0 && <p>Side results · {complete} {complete===1?"round":"rounds"} with both sides logged, {pairs.length-complete} with one side logged</p>}
    {trend && <div className="progressTrend">
      {trends.length>1 ? <label>Exercise trend
        <select value={trend[0]} onChange={event=>setSelected(event.target.value)}>
          {trends.map(([name])=><option key={name}>{name}</option>)}
        </select>
      </label> : <h3>{trend[0]}</h3>}
      <p>{trend[1]}</p>
      {trend[2].filter(Number.isFinite).length>1 ? <>
        <Graph values={trend[2]}/>
        <small>Gaps mark weeks without two logged rounds. Work intervals can vary by program week.</small>
      </> : <small>Log both rounds in another program week to see a trend.</small>}
      <dl className="progressRecordList">{trend[2].map((value,i)=>Number.isFinite(value) &&
        <div key={i}><dt>Week {i+1}</dt><dd>{value}</dd></div>)}</dl>
    </div>}
  </details>;
}

function Measurements({data,week,saveMeasurements}) {
  const dialog=useRef(null);
  const weekPicker=useRef(null);
  const [selected,setSelected]=useState(week);
  const [drafts,setDrafts]=useState({});
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const current=data[selected+"-0"]?.metrics || {};
  const draft=drafts[selected] || {};
  const history=weeks.filter(w=>fields.some(([key])=>data[w+"-0"]?.metrics?.[key]!=null));

  function open() {
    setSelected(week);
    setDrafts({});
    setError("");
    setNotice("");
    dialog.current.showModal();
    weekPicker.current.focus();
  }
  function submit(event) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    const values=Object.fromEntries(fields.flatMap(([key])=>{
      const value=form.get(key);
      return value==="" ? [] : [[key,Number(value)]];
    }));
    const message=saveMeasurements(selected,values);
    if (message) { setError(message); return; }
    dialog.current.close();
    setNotice("Measurements saved for Week "+selected+".");
  }

  return <section className="measurementsCard" aria-labelledby="measurementsHeading">
    <div className="row">
      <div><h3 id="measurementsHeading">Measurements</h3><small>Optional weekly check-in</small></div>
      <button id="logMeasurements" type="button" onClick={open}>Log measurements</button>
    </div>
    <span className="measurementNotice" role="status">{notice}</span>
    <dialog className="measurementSheet" ref={dialog} aria-labelledby="measurementTitle">
      <h2 id="measurementTitle">Log measurements</h2>
      <p>Choose a program week and enter any measurements you track.</p>
      <form onSubmit={submit}>
        <label>Program week
          <select ref={weekPicker} value={selected} onChange={event=>{setSelected(Number(event.target.value));setError("")}}>
            {weeks.map(w=><option key={w} value={w}>Week {w}</option>)}
          </select>
        </label>
        {fields.map(([key,label,unit])=><label key={key}>{label} ({unit})
          <input type="number" name={key} inputMode="decimal" min="0" max={key==="fat"?100:undefined} step="any"
            value={draft[key] ?? current[key] ?? ""} onChange={event=>{
              const value=event.target.value;
              setDrafts({...drafts,[selected]:{...draft,[key]:value}});
              setError("");
            }}/>
        </label>)}
        {fields.some(([key])=>current[key]!=null) && <small>Clear a saved value and tap Save to remove it.</small>}
        {error && <p className="measurementError" role="alert">{error}</p>}
        <div className="row measurementActions">
          <button type="button" onClick={()=>dialog.current.close()}>Cancel</button>
          <button className="primary" type="submit">Save measurements</button>
        </div>
      </form>
      {history.length>0 && <details className="progressDetail measurementHistory">
        <summary>Measurement history</summary>
        <dl className="progressRecordList">{history.map(w=><div key={w}>
          <dt>Week {w}</dt><dd>{fields.flatMap(([key,label,unit])=>{
            const value=data[w+"-0"].metrics[key];
            return value==null ? [] : [label+" "+value+(unit==="%"?unit:" "+unit)];
          }).join(" · ")}</dd>
        </div>)}</dl>
        {fields.map(([key,label,unit])=>{
          const values=weeks.map(w=>data[w+"-0"]?.metrics?.[key]);
          return values.filter(Number.isFinite).length>1 &&
            <div className="progressTrend" key={key}><h3>{label}</h3><Graph unit={unit} values={values}/></div>;
        })}
      </details>}
    </dialog>
  </section>;
}

function FileAction({label,action}) {
  return <label>{label} <input type="file" accept=".json" onChange={e=>{
    const file=e.target.files[0];
    e.target.value="";
    if (file) action(file);
  }}/></label>;
}

const milestones = [
  [1,"First mission"], [7,"Seven strong"], [14,"Quarter mark"],
  [28,"Halfway there"], [42,"Home stretch"], [56,"Program complete"]
];

export function achievements(data) {
  const count = Object.values(data).filter(r=>r.done).length;
  return {count, earned:milestones.filter(([target])=>count>=target),
    next:milestones.find(([target])=>count<target)};
}

function Progress({custom,saved,recover,removeSaved,data,plan,days,focus,validResult,backup,restore,importMissing,week,saveMeasurements}) {
  const today = useLocalToday();
  const activity = MissionHistory.dailyActivity(data,custom.history,today);
  const {count,earned,next}=achievements(data);
  return <>
    <h2>Your progress</h2>
    <WeeklyProgress activity={activity} today={today}/>
    {(saved.length>0 || custom.saved.length>0) && <section className="unfinished">
      <h3>In progress</h3>
      {saved.map(s=><div className="pausedWorkout" key={s.week+"-"+s.day}>
        <b>{s.title}</b><small>{s.detail}</small>
        <progress aria-label={s.title} max={100} value={s.percent}/>
        <div className="row"><button onClick={()=>recover(s.week,s.day)}>Resume workout</button>
        <button className="text danger" onClick={()=>removeSaved(s.week,s.day)}>Discard</button></div>
      </div>)}
      {custom.saved.map(entry => <div className="pausedWorkout" key={entry.id}>
        <b>{entry.title}</b><small>{entry.step}</small>
        <div className="row">
          <button onClick={()=>custom.resume(entry.id)}>Resume routine</button>
          <button className="text danger" onClick={()=>custom.discard(entry.id)}>Discard</button>
        </div>
      </div>)}
    </section>}
    <details className="progressDisclosure workoutHistory">
      <summary>Workout history<small>Calendar, streaks and program progress</small></summary>
      <ActivityTrends activity={activity} today={today}/>
      <Calendar data={data} days={days} focus={focus} today={today}/>
      {custom.history.length>0 && <details className="progressDetail customProgress">
        <summary>Custom workouts</summary>
        {custom.history.map(item => <div className="customRoutine" key={item.id}>
          <b>{item.name}</b>
          <small>{item.date} · {Math.floor(item.seconds / 60)}:{String(item.seconds % 60).padStart(2,"0")} · {item.finished} finished · {item.skipped} skipped</small>
        </div>)}
      </details>}
      <details className="progressDetail totals">
        <summary>{count} / 56 missions complete</summary>
        <progress aria-label="Missions complete" max={56} value={count}/>
        {weeks.map(w=>{
          const n=plan.filter((_,d)=>data[w+"-"+d]?.done).length;
          return <p key={w}>Week {w} · {n}/7 <progress aria-label={"Week "+w} max={7} value={n}/></p>;
        })}
        <div className="awards"><h3>Achievements</h3>
          {earned.map(([target,title])=><div key={target}><b>{target}</b>{title}</div>)}
          {next && <p>Next up · {next[1]} at {next[0]} {next[0]===1?"mission":"missions"}</p>}
        </div>
      </details>
      <Records data={data} plan={plan} validResult={validResult}/>
    </details>
    <Measurements data={data} week={week} saveMeasurements={saveMeasurements}/>
    <details className="progressDisclosure progressData">
      <summary>Backup &amp; restore</summary>
      <button onClick={backup}>Export JSON backup</button>
      <FileAction label="Import missing sessions" action={importMissing}/>
      <p>Import adds missing sessions to your history.</p>
      <FileAction label="Restore backup (replace all)" action={restore}/>
      <p>Restore replaces your program history and measurements.</p>
    </details>
  </>;
}

let root;
export function show(container,props) {
  root ??= createRoot(container);
  flushSync(()=>root.render(<Progress {...props}/>));
}
export function close() {
  root?.unmount();
  root=undefined;
}

export {dailyPick} from "./home";
import {Home} from "./home";
export function showHome(container, props) {
  root = createRoot(container);
  flushSync(()=>root.render(<Home {...props}/>));
}
