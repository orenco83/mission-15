"use strict";
// This prototype intentionally has no account, analytics or persistence layer.
const {focus,plan,scheduleFor,advance}=MissionScheduler;
const main=document.querySelector("main"),nav=document.querySelector("nav"),sheet=document.querySelector("dialog");
const paths={
 Home:"M3 10L12 3L21 10V21H15V14H9V21H3Z",
 Explore:"M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M16 8L13 13L8 16L11 11Z",
 Progress:"M4 20V13M12 20V4M20 20V9",
 Profile:"M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7 M4 21V19Q4 14 12 14T20 19V21Z",
 fire:"M12 2C14 9 7 8 8 13Q5 12 6 8C-2 20 13 26 19 19Q23 14 17 8Q18 12 15 13Q17 7 12 2Z",
 time:"M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L16 14",
 check:"M5 12L10 17L20 7",play:"M6 4L20 12L6 20Z",pause:"M8 5V19M16 5V19",
 skip:"M5 5L15 12L5 19ZM19 5V19",next:"M9 5L16 12L9 19",close:"M6 6L18 18M6 18L18 6",
 goal:"M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12",
 week:"M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7",
 sound:"M3 9H7L12 4V20L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19",
 mute:"M3 9H7L12 4V20L7 15H3ZM16 9L22 15M16 15L22 9",
 award:"M19 9A7 7 0 1 1 5 9A7 7 0 1 1 19 9M7 15L5 22L12 19L19 22L17 15",
 swap:"M3 8H20L16 4M21 16H4L8 20"
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}" ${k==="play"?'fill="currentColor"':""}/></svg>`;
const logo=`<div class="brand"><svg viewBox="0 0 36 30" aria-hidden="true"><circle cx="23" cy="9" r="8" fill="#ffab73"/><path d="M2 25L12 6L23 25M17 25L24 14L32 25" stroke="#106d65" stroke-width="5"/></svg><span>Mission <b>15</b></span></div>`;
const art=(i,inside="")=>`<div class="art" style="--thumb:${i%2?91.7:8.3}%;background-position:${i%2?99.7:0.3}% ${0.15+Math.floor(i/2)*33.23}%">${inside}</div>`;
const tabs=["Home","Explore","Progress","Profile"];
const settings={Name:"Alex",Goal:"Get stronger",Experience:"Just starting","Weekly target":"3 days","Voice cues":"Off"};
const fields={Goal:["Get stronger","Improve mobility","Build consistency","Feel more energized"],Experience:["Just starting","Returning","Experienced"],"Weekly target":Array.from({length:7},(_,i)=>i+1+(i?" days":" day")),"Voice cues":["Off","On"]};
const dates=[1,3,4,8,10,12,14,15,18,19,20,21,22];
const weekdays=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
let selected=2,category="All",session=null,job;
const streak=()=>dates.includes(23)?6:5;
const badge=()=>`<span class="badge">${icon("fire")}${streak()} days</span>`;
const masthead=()=>`<div class="row">${logo}${badge()}</div>`;
const meta=i=>`<div class="line meta">${icon("time")}15 min · ${i===6?"Gentle recovery":"2 rounds"} · ${plan[i].length} moves</div>`;
const startButton=i=>`<button class="action" onclick="begin(${i})">${icon("play")}Start workout</button>`;
const foot='<p class="preview">Design preview · Sample data only</p>';
function home(){
  const count=dates.filter(d=>d>=21).length;
  return masthead()+`<h1>Good morning, <span id="name"></span></h1>
    <p>${dates.includes(23)?"You’ve logged today’s workout.":"Ready for your 15 minutes?"}</p>
    <section class="feature">${art(selected,'<span class="eyebrow">Today’s workout</span>')}
    <div class="desc"><h2>${focus[selected]}</h2>${meta(selected)}${startButton(selected)}</div></section>
    <button class="center link other" onclick="go('Explore')">${icon("swap")} Choose another workout</button>
    <div class="week"><div class="row"><h3>This week</h3><strong>${count} of ${settings["Weekly target"]}</strong></div>
    <div class="strip">${weekdays.map((day,i)=>`<div><small>${day}</small><span class="dot ${dates.includes(21+i)?"hit":i===2?"today":""}">${dates.includes(21+i)?icon("check"):`${21+i}`}</span></div>`).join("")}</div></div>`;
}
const groups={All:[0,1,2,3,4,5,6],Strength:[0,1,2,4],Cardio:[3,5],Mobility:[6]};
function explore(){
  return `${masthead()}<h1>Explore</h1><p>Find a 15-minute routine for today.</p>
  <div class="pills">${Object.keys(groups).map(k=>`<button aria-pressed="${category===k}" onclick="category='${k}';render()">${k}</button>`).join("")}</div>
  ${groups[category].map(i=>`<button class="routine" onclick="detail(${i})">${art(i)}<span>${focus[i]}<small>15 min · ${plan[i].length} moves</small></span>${icon("next")}</button>`).join("")}`;
}
function modal(title,body){
  sheet.innerHTML=`<div class="row"><h2 id="sheet">${title}</h2><button class="round" aria-label="Close" onclick="sheet.close()">${icon("close")}</button></div>`+body;
  sheet.showModal();
  sheet.scrollTop=0;
}
function detail(i){
  modal(focus[i],art(i)+meta(i)+plan[i].map(([name,target])=>`<p class="row"><b>${name}</b><small>${target}</small></p>`).join("")+startButton(i)+
    `<button class="link other" onclick="sheet.close();selected=${i};go('Home')">Choose for today</button>`);
}
function progress(){
  return `${masthead()}<h1>Your progress</h1><section class="stats"><small>Current streak</small><h2>${streak()} days</h2>
  <div class="row"><div><b>${dates.length}</b><small>Active days</small></div><div><b>${dates.length*15}</b><small>Minutes</small></div><div><b>${streak()}</b><small>Best streak</small></div></div></section>
  <section><div class="row"><h3>December 2026</h3>${icon("week")}</div><div class="month">
  ${weekdays.map(d=>`<small>${d[0]}</small>`).join("")}<i></i>
  ${Array.from({length:31},(_,j)=>`<span class="${dates.includes(j+1)?"hit":j===22?"today":""}">${j+1}</span>`).join("")}</div>
  <small class="center" style="margin-top:14px">● &nbsp; Workout completed</small></section>
  <section class="line">${icon("award")}<div><h3>Seven-day streak</h3><small>${7-streak()} more ${streak()===6?"day":"days"} to your next milestone</small></div></section>`;
}
function edit(key){
  modal("Edit "+key.toLowerCase(),`<form><label>${key}${key==="Name"?'<input required maxlength="24">':`<select>${fields[key].map(v=>`<option>${v}</option>`).join("")}</select>`}</label><button class="action">Save</button></form>`);
  const field=sheet.querySelector("input,select");
  field.value=settings[key];
  sheet.querySelector("form").onsubmit=e=>{
    e.preventDefault();settings[key]=field.value.trim()||"Alex";
    if(key==="Goal") selected={"Get stronger":2,"Improve mobility":6,"Build consistency":1,"Feel more energized":3}[settings.Goal];
    sheet.close();render();
  };
}
const setting=(key,symbol)=>`<button class="setting" onclick="edit('${key}')">${icon(symbol)}${key}<small>${settings[key]}</small>${icon("next")}</button>`;
function profile(){
  return `${masthead()}<h1>Profile</h1><div class="line identity">
  <svg class="avatar" viewBox="0 0 60 60"><rect width="60" height="60" fill="#ffdeb9"/><circle cx="39" cy="20" r="12" fill="#fc9559"/><path d="M0 46L18 15L34 35L45 24L60 44V60H0Z" fill="#68af9f"/><path d="M0 35Q14 49 32 38T60 34V60H0Z" fill="#145954"/></svg>
  <div><h2 id="name"></h2><small>Member since December</small></div><button class="link" onclick="edit('Name')">Edit</button></div>
  <div class="eyebrow">My training</div><section class="group">${setting("Goal","goal")}${setting("Experience","Progress")}${setting("Weekly target","week")}</section>
  <div class="eyebrow">Preferences</div><section class="group">${setting("Voice cues","sound")}
  <button class="setting" onclick="info('Measurements')">${icon("Progress")}Measurements<small>Weekly log</small>${icon("next")}</button>
  <button class="setting" onclick="info('Account')">${icon("Profile")}Account<small>Guest</small>${icon("next")}</button></section>
  <p>Try changing your goal to see a different workout on Home. Changes reset when you reload.</p>`;
}
function info(key){
  modal(key,key==="Account"?"<p>This preview uses a sample profile. Sign-in and cloud sync stay in the current app.</p>":"<p>Weekly measurements · Sample data</p><p>Weight · 155 lb</p><p>Waist · 31 in</p><p>Body fat · 21%</p>");
}
function go(tab){
  if(sheet.open)sheet.close();
  if(location.hash==="#"+tab)render();else location.hash=tab;
}
function render(){
  if(sheet.open)sheet.close();
  const tab=location.hash.slice(1);
  if(tab==="Workout"){
    if(!session)setup(selected,1);
    return player();
  }
  endSession();
  main.className="";
  const page=tabs.includes(tab)?tab:"Home";
  main.innerHTML=({Home:home,Explore:explore,Progress:progress,Profile:profile})[page]()+foot;
  const name=main.querySelector("#name");
  if(name)name.textContent=settings.Name;
  nav.hidden=false;
  nav.innerHTML=tabs.map(t=>`<button aria-current="${page===t?"page":"false"}" onclick="go('${t}')"><span>${icon(t)}</span>${t}</button>`).join("");
  scrollTo(0,0);
}
function endSession(){
  clearInterval(job);
  session=null;
  window.speechSynthesis?.cancel();
}
function setup(i,idx){
  const steps=scheduleFor(1,i,(_,target)=>target);
  session={i,idx,steps,left:steps[idx][1]*1000,paused:false,skipped:0};
  session.end=performance.now()+session.left;
}
function begin(i){
  selected=i;
  setup(i,0);
  go("Workout");
}
function speak(text){
  if(settings["Voice cues"]==="On" && window.speechSynthesis){
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  }
}
function voice(){
  const on=settings["Voice cues"]==="On";
  settings["Voice cues"]=on?"Off":"On";
  if(on)window.speechSynthesis?.cancel();else speak("Voice on");
  voiceButton();
}
function voiceButton(){
  const btn=main.querySelector("#voice");
  const on=settings["Voice cues"]==="On";
  btn.setAttribute("aria-pressed",on);
  btn.innerHTML=icon(on?"sound":"mute");
}
function pause(){
  const s=session;
  if(!s || !s.steps[s.idx])return;
  if(s.paused)s.end=performance.now()+s.left;
  else {s.left=Math.max(0,s.end-performance.now());window.speechSynthesis?.cancel();}
  s.paused=!s.paused;
  update();
}
function skip(){
  const s=session;
  if(!s.steps[s.idx])return;
  if(MissionScheduler.leadIn(s.steps,s.idx)&&s.left>5000)s.left=5000;
  else{
    if(s.steps[s.idx][3])s.skipped++;
    s.idx++;
    s.left=(s.steps[s.idx]?.[1]||0)*1000;
  }
  s.end=performance.now()+s.left;
  update();
}
function finish(){
  clearInterval(job);
  const n=session.steps.filter(x=>x[3]).length;
  main.innerHTML=`<div class="row">${logo}${badge()}</div><h1>Session summary</h1>
    <section class="feature">${art(6)}<div class="desc"><h2>${focus[session.i]}</h2>
    <p>${n-session.skipped} intervals finished · ${session.skipped} skipped</p>
    <p>Only mark complete if you finished the exercises.</p>
    <button class="action" onclick="if(!dates.includes(23))dates.push(23);go('Progress')">Mark complete</button>
    <button class="other link" onclick="go('Home')">Leave without logging</button></div></section>${foot}`;
}
function update(){
  const s=session;
  if(!s)return;
  if(!s.paused){
    const a=advance(s.steps,s.idx,s.end,performance.now());
    s.idx=a.idx;s.end=a.end;s.left=a.timeLeftMs;
  }
  const step=s.steps[s.idx],next=s.steps[s.idx+1];
  if(!step)return finish();
  const prep=MissionScheduler.leadIn(s.steps,s.idx)&&s.left<=5000;
  const name=prep?next[3]:step[3];
  const seconds=prep?5:step[1];
  const title=name||step[0];
  const side=!prep&&timedSides[name]?MissionScheduler.sidePhase(seconds,s.left):null;
  const key=s.idx+"-"+prep;
  if(s.key!==key){
    s.key=key;s.lastFrame=-1;s.image=null;
    const target=plan[s.i].find(([move])=>move===name)?.[1];
    const round=s.i===6?"Recovery":step[2]?"Round "+(Number(step[2][2])+1)+" of 2":focus[s.i];
    main.innerHTML=`<div class="row"><button class="round" aria-label="Exit workout" onclick="go('Home')">${icon("close")}</button>
      <b>${focus[s.i]} · 15 min</b><button class="round" aria-label="Voice cues" id="voice" onclick="voice()"></button></div>
      <div class="track"><div></div></div>
      <div class="eyebrow">${prep?"Get ready":round}${target?" · "+target:""}</div>
      <h1 aria-live="polite">${title}</h1>
      ${name?'<canvas width="384" height="240" role="img" aria-label="Illustrated movement"></canvas>':art(step[0]==="Warm-up"?7:6)}
      <b id="cue"></b><small>${name?"Illustrated preview · Technique unverified":"Keep your movement comfortable."}</small>
      <div class="line controls"><button id="pause" onclick="pause()"></button>
      <div class="dial"><strong></strong></div><button onclick="skip()">${icon("skip")}${prep?"Skip prep":"Skip"}</button></div>
      <div class="row next"><div><small>${prep?"Starting next":"Up next"}</small><strong>${next?.[3]||next?.[0]||"Summary"}</strong></div>
      ${next?`<b>${next[1]} sec</b>`:""}</div>${foot}`;
    voiceButton();
    if(name){
      s.image=new Image();
      s.image.src="../"+studies[name].replace(".mp4",".webp");
    }
    if(!s.paused)speak(prep?"Get ready for "+title:title);
    scrollTo(0,0);
  }
  const duration=alternatingSides[name]||name==="Thoracic rotations"?6000:
    ["Push-ups","Bodyweight squats"].includes(name)?3600:4000;
  const frame=Math.floor(((seconds*1000-s.left)%duration)*40/duration);
  const canvas=main.querySelector("canvas");
  const image=s.image;
  const index=matchMedia("(prefers-reduced-motion: reduce)").matches?0:frame;
  if(image?.naturalWidth && index!==s.lastFrame){
    canvas.getContext("2d").drawImage(image,index%5*384,Math.floor(index/5)*240,384,240,0,0,384,240);
    s.lastFrame=index;
  }
  if(side)canvas.style.transform=timedSides[name][0]===side.side?"":"scaleX(-1)";
  const cue=main.querySelector("#cue");
  const text=side?sideText(name,side.side):alternatingSides[name]?"Alternate sides":
    name==="Bodyweight squats"?"Keep heels down. Move within a pain-free range.":name?"Move at your own pace.":"";
  if(cue.textContent!==text)cue.textContent=text;
  const t=side?.seconds||Math.ceil(s.left/1000);
  const time=String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0");
  const clock=main.querySelector(".dial strong");
  if(clock.textContent!==time)clock.textContent=time;
  clock.parentNode.style.setProperty("--angle",t/(side?.duration||seconds)*360+"deg");
  main.querySelector(".track div").style.width=(900-s.left/1000-s.steps.slice(s.idx+1).reduce((n,x)=>n+x[1],0))/9+"%";
  const toggle=main.querySelector("#pause");
  const label=s.paused?"Resume":"Pause";
  if(toggle.textContent!==label)toggle.innerHTML=icon(s.paused?"play":"pause")+label;
}
function player(){
  nav.hidden=true;
  main.className="player";
  clearInterval(job);
  job=setInterval(update,60);
  update();
}
document.addEventListener("visibilitychange",()=>{if(document.hidden && session && !session.paused)pause();});
window.addEventListener("hashchange",render);
render();
