import Calendar, {useLocalToday} from "./calendar";
import WeeklyProgress from "./weekly-progress";
import React from "react";
import {createRoot} from "react-dom/client";
import {flushSync} from "react-dom";

const weeks = Array.from({length:8}, (_,i)=>i+1);
const fields = [
  ["weight","Weight","lb",1], ["fat","Body fat","%",0.1], ["waist","Waist","in",1]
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
    </svg><small>{unit}</small>
  </>;
}

function Records({data,plan,validResult}) {
  return <section><h2>Personal records</h2>
    {["Push-ups","Forearm plank","Bodyweight squats"].map(name=>{
      const values = [];
      for (const w of weeks) plan.slice(0,6).forEach((moves,d)=>{
        const index=moves.findIndex(([n])=>name===n);
        if (index<0) return;
        for (const round of [0,1]) {
          const v=data[w+"-"+d]?.results?.[index+"-"+round];
          if (validResult(v)) values.push(+v);
        }
      });
      return <p key={name}>{name}: <strong>{values.length ?
        Math.max(...values)+(name==="Forearm plank"?" sec":" reps") : "Not logged"}</strong></p>;
    })}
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

function Progress({custom,saved,recover,removeSaved,data,plan,days,focus,validResult,backup,restore,importMissing,metric}) {
  const today = useLocalToday();
  const {count,earned,next}=achievements(data);
  const pairs=Object.values(data).flatMap(r=>Object.values(r.sides || {}));
  const complete=pairs.filter(p=>p.Left!=null && p.Right!=null).length;
  const monday=w=>data[w+"-0"];
  function rounds(index,combine) {
    return weeks.map(w=>{
      const r=monday(w)?.results || {};
      const values=[r[index+"-0"],r[index+"-1"]];
      return values.every(validResult) ? combine(...values.map(Number)) : null;
    });
  }
  const reps=rounds(0,(a,b)=>a+b);
  return <>
    <h2>Your progress</h2>
    {saved.length>0 && <section className="unfinished"><h3>In progress</h3>
      {saved.map(s=><div key={s.week+"-"+s.day}>
        <b>{s.title}</b><small>{s.detail}</small>
        <progress aria-label={s.title} max={100} value={s.percent}/>
        <div className="row"><button onClick={()=>recover(s.week,s.day)}>Resume workout</button>
        <button className="text danger" onClick={()=>removeSaved(s.week,s.day)}>Discard</button></div>
      </div>)}
    </section>}
    <WeeklyProgress data={data} history={custom.history} today={today}/>
    {(custom.saved.length > 0 || custom.history.length > 0) && <section className="customProgress">
      <h3>Custom workouts</h3>
      {custom.saved.map(entry => <div className="customRoutine" key={entry.id}>
        <b>{entry.title}</b><small>{entry.step}</small>
        <div className="flex">
          <button onClick={()=>custom.resume(entry.id)}>Resume routine</button>
          <button className="text danger" onClick={()=>custom.discard(entry.id)}>Discard</button>
        </div>
      </div>)}
      {custom.history.length > 0 && <details open={!custom.saved.length}><summary>Workout history</summary>
        {custom.history.map(item => <div className="customRoutine" key={item.id}>
          <b>{item.name}</b>
          <small>{item.date} · {Math.floor(item.seconds / 60)}:{String(item.seconds % 60).padStart(2,"0")} · {item.finished} finished · {item.skipped} skipped</small>
        </div>)}
      </details>}
    </section>}
    <Calendar data={data} days={days} focus={focus} today={today}/>
    <section className="totals"><h2>{count} / 56 missions complete</h2>
      <progress aria-label="Missions complete" max={56} value={count}/>
      {weeks.map(w=>{
        const n=plan.filter((_,d)=>data[w+"-"+d]?.done).length;
        return <p key={w}>Week {w} · {n}/7 <progress aria-label={"Week "+w} max={7} value={n}/></p>;
      })}
    </section>
    <section className="awards"><h2>Achievements</h2>
      {earned.map(([target,title])=><div key={target}><b>{target}</b>{title}</div>)}
      {next && <p>Next up · {next[1]} at {next[0]} {next[0]===1?"mission":"missions"}</p>}
      <small>Each program day marked complete counts once.</small>
    </section>
    <section><h2>Push-up progress</h2><p>Monday total actual reps, both rounds</p>
      {weeks.map((w,i)=><p key={w}>Week {w}: {reps[i] ?? "Not logged"}</p>)}
    </section>
    <section><button onClick={backup}>Export JSON backup</button>
      <FileAction label="Import missing sessions" action={importMissing}/>
      <p>Existing sessions stay here. Review conflicts before moving devices.</p>
      <FileAction label="Restore backup (replace all)" action={restore}/>
      <p>Export regularly. Clearing browser data can erase local sessions.</p>
    </section>
    <section><h2>Side tracking</h2><p>Both sides logged · {complete} rounds</p>
      <p>One side logged · {pairs.filter(p=>Object.keys(p).length).length-complete} rounds</p></section>
    <section id="metrics"><h2>Body composition</h2><p>Weekly measurements, stored with your existing backup.</p>
      {weeks.map(w=><div key={w} className="flex">
        {fields.map(([k,label,unit,min],i)=><label key={k}>{i===0?"W"+w+" ":""}{label} ({unit}) <input
          aria-label={`W${w} ${label} (${unit})`} type="number" min={min} max={k==="fat"?100:undefined} step=".1"
          defaultValue={monday(w)?.metrics?.[k] ?? ""}
          onBlur={e=>{if (e.target.value!==e.target.defaultValue) metric(w,k,e.target.value,e.target)}}/></label>)}
      </div>)}
      <div className="charts">
        {fields.map(([k,label,unit])=><React.Fragment key={k}><h3>{label}</h3>
          <Graph unit={unit} values={weeks.map(w=>monday(w)?.metrics?.[k])}/></React.Fragment>)}
        <h3>Monday push-ups</h3><Graph unit="total reps" values={reps}/>
        <h3>Monday plank</h3><Graph unit="best round, seconds" values={rounds(4,Math.max)}/>
      </div>
    </section>
    <Records data={data} plan={plan} validResult={validResult}/>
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
