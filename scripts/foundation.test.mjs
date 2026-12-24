import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync, existsSync, readdirSync } from "node:fs";

const read = file => readFileSync(file, "utf8");
const history = vm.runInNewContext(read("history-store.js") + "\nMissionHistory");
const parse = data => history.parse(JSON.stringify(data), (d,i) => d===0 && i===1);

test("existing key and unwrapped backups round trip through an injected store", () => {
  const map = new Map();
  const store = history.create(() => ({
    getItem: key => map.get(key), setItem: (k,v) => map.set(k,v)
  }), () => true);
  const legacy = {"1-0": {results:{"0-0":"7"}, done:true, effort:4,
    metrics:{fat:20}, sides:{"1-0":{Right:"5",Left:"4"}}}};
  store.write(legacy);
  assert.equal(map.get("mission15-v1"), JSON.stringify(legacy));
  assert.deepEqual(JSON.parse(history.exportJSON(store.read())), legacy);
});

test("preview preserves conflicts, imports over empty cards and is repeatable", () => {
  const local = parse({"1-0": {results:{},done:false}, "2-0":{results:{"0-0":"8"}},
    "3-0":{results:{},metrics:{weight:155}}, "4-0":{results:{},future:true}});
  const incoming = parse({"1-0":{results:{},sides:{"1-0":{Left:4}}},
    "2-0":{results:{"0-0":"7"}}, "3-0":{metrics:{weight:155},results:{}},
    "4-0":{results:{},done:true},"5-2":{results:{},done:false}});
  const {added,conflicts,next} = history.preview(local,incoming);
  assert.equal(added,1);
  assert.deepEqual([...conflicts],["2-0","4-0"]);
  assert.equal(next["2-0"].results["0-0"],"8");
  assert.equal(local["1-0"].sides,undefined);
  assert.equal(history.preview(next,incoming).added,0);
});

test("invalid side slots and unknown keys fail validation", () => {
  assert.throws(() => parse({"1-0":{results:{},sides:{"0-0":{Left:1}}}}));
  assert.throws(() => history.parse('{"__proto__":{"results":{}}}', () => true));
});

test("web and bundled assets use the same library and distinct offline strategies", () => {
  for (const target of ["web","mobile"]) {
    const root = "dist/" + target + "/";
    const files = readdirSync(root,{recursive:true});
    assert.equal(files.filter(f => f.endsWith(".mp4")).length,49);
    assert.equal(files.some(f => /\.(py|md|gif|ts)$/.test(f)),false);
    assert.equal(existsSync(root+"sw.js"),target==="web");
    assert.equal(read(root+"index.html").includes("data-bundled"),target==="mobile");
    assert.equal(read(root+"history-store.js"),read("history-store.js"));
  }
});

import {reconcile} from "../src/sync.mjs";

test("independent sessions merge, simultaneous edits need a choice", () => {
  const round = value => ({results:{"0-0":value}});
  const base = {"1-0":round("1"), "1-1":round("2")};
  const local = {...base,"1-1":round("4"),"1-2":round("5")};
  const remote = {"1-0":round("3"),"1-1":round("6")};
  const {result, conflicts} = reconcile(base,local,remote);
  assert.deepEqual(conflicts,["1-1"]);
  assert.deepEqual(result, {...remote,"1-2":round("5")});
  assert.equal(local["1-1"].results["0-0"],"4");
  assert.deepEqual(reconcile(result,result,result).conflicts,[]);
});

const engine = vm.runInNewContext(read("scheduler.js")+"\nMissionScheduler");
test("56 deterministic sessions preserve 900 seconds and interval boundaries",()=>{
  for(let week=1;week<=8;week++) for(let day=0;day<7;day++){
    const steps=engine.scheduleFor(week,day,(_,t)=>t);
    assert.equal(steps.length,day===6?7:23);
    let elapsed=0;
    for(const [i,step] of steps.entries()){
      elapsed+=step[1]*1000;
      const at=now=>engine.advance(steps,0,steps[0][1]*1000,now);
      assert.equal(at(elapsed-1).idx,i);
      assert.equal(at(elapsed).idx,i+1);
      if(engine.leadIn(steps,i)){
        assert.equal(at(elapsed-engine.prepSeconds*1000).remaining,5);
        assert.ok(steps[i+1][3]);
      }
    }
    assert.equal(elapsed,900000);
    assert.equal(engine.advance(steps,0,steps[0][1]*1000,elapsed+2000).remaining,0);
  }
  assert.equal(engine.sidePhase(35,17501).side,"Right");
  assert.equal(engine.sidePhase(35,17500).side,"Left");
  assert.throws(()=>engine.scheduleFor(9,0,()=>""),/week/);
});

test("session summaries distinguish exercises, lead-ins and skipped time",()=>{
  for(let day=0;day<7;day++) {
    const steps=engine.scheduleFor(1,day,(_,t)=>t);
    const removed=steps.map(()=>0);
    const full=engine.summarize(steps,removed);
    assert.equal(full.seconds,900);
    assert.equal(full.finished,day===6?7:10);
    const work=steps.findIndex(s=>s[3]);
    removed[work]=12500;
    if(day!==6) removed[0]=115000;
    const partial=engine.summarize(steps,removed);
    assert.equal(partial.seconds,day===6?887:772);
    assert.equal(partial.finished,full.finished-1);
    assert.equal(partial.skipped,1);
    assert.equal(partial.shortened,day===6?0:1);
    assert.equal(engine.summarize(steps,undefined),null);
    assert.equal(engine.summarize(steps,[]),null);
    removed[0]=999999;
    assert.equal(engine.summarize(steps,removed),null);
  }
});

test("local calendar counts distinct days, respects gaps, leap years and legacy records",()=>{
  const log=(session,date)=>history.checkIn(session,date,true);
  const legacy={results:{},done:true};
  const one=log(legacy,"2024-02-28");
  const two=log(log(one,"2024-02-29"),"2024-03-01");
  const records=parse({"1-0":two,"1-1":log({results:{}},"2024-03-01"),"1-2":legacy});
  const stats=history.consistency(records,"2024-03-02");
  assert.equal(stats.current,3);
  assert.equal(stats.sessions["2024-03-01"].length,2);
  assert.equal(stats.undated,2);
  assert.equal(history.consistency(records,"2024-03-03").current,0);
  assert.equal(history.consistency(records,"2024-03-03").best,3);
  assert.equal(history.consistency(records,"2024-02-29").best,2);
  assert.equal(history.checkIn(one,"2024-02-28",false).done,true);
  assert.equal(log(two,"2024-03-01").workoutDates.length,3);
  for(const dates of [["2023-02-29"],["2024-01-01","2024-01-01"],["x"],{}])
    assert.throws(()=>parse({"1-0":{results:{},workoutDates:dates}}));
  for(const dates of [["2025-12-31","2026-01-01"],["2026-03-08","2026-03-09"],["2026-11-01","2026-11-02"]])
    assert.equal(history.consistency({"1-0":{done:true,workoutDates:dates}},dates[1]).current,2);
});

test("undo of the last dated check-in survives a sync round trip",()=>{
  const day="2026-03-01";
  const original=history.checkIn({results:{}},day,true);
  const undone=history.checkIn(original,day,false);
  const base={"1-0":original};
  const local={"1-0":undone};
  const cloud=reconcile(base,local,base).result;
  assert.equal(cloud["1-0"].done,false);
  assert.equal(history.consistency(reconcile(base,base,cloud).result,day).current,0);
});

test("personal training keeps goals distinct, caps picks and prioritizes recovery",()=>{
  const profile={goal:"Get stronger",level:"Just starting",target:3};
  const rec=(overrides={},data={})=>engine.recommend({...profile,...overrides},7,data,"2026-03-09");
  assert.equal(rec().picks[0],2);
  assert.equal(rec({level:"Experienced"}).picks[0],4);
  assert.equal(rec({goal:"Improve mobility"}).picks[0],6);
  assert.equal(rec({goal:"Feel more energized"}).picks[0],3);
  assert.equal(rec({goal:"Build consistency"}).picks[0],1);
  const history={"7-2":{done:true,effort:"9",workoutDates:["2026-03-08"]}};
  const result=rec({level:"Experienced"},history);
  assert.equal(result.picks[0],6);
  assert.equal(result.easier,true);
  assert.equal(result.picks.length,2);
  assert.ok(!result.picks.includes(2));
  assert.equal(rec({target:1},history).picks.length,0);
  history["7-2"].workoutDates=["2026-03-07"];
  assert.equal(rec({},history).hard,false);
  delete history["7-2"].workoutDates;
  assert.equal(rec({},history).hard,false);
});

test("preferred weekdays roll forward without changing program history",()=>{
  const dates=(today,defer)=>Array.from(engine.trainingDates(today,[0,2],3,defer));
  assert.deepEqual(dates("2026-03-09",false),["2026-03-09","2026-03-11","2026-03-16"]);
  assert.deepEqual(dates("2026-03-09",true),dates("2026-03-10",false));
  assert.equal(engine.trainingDates("2026-03-09",[],4,false).length,0);
  assert.equal(engine.trainingDates("2026-12-31",[3],7,true).length,7);
});

test("lighter pace preserves all 56 slots, 15 minutes and equal sides",()=>{
  for(let w=1;w<=8;w++) for(let d=0;d<7;d++) {
    const run=light=>engine.scheduleFor(w,d,(_,t)=>t,light);
    const light=run(true), normal=run(false);
    assert.equal(light.reduce((s,v)=>s+v[1],0),900);
    assert.deepEqual(light.map(s=>s[2]),normal.map(s=>s[2]));
    if(d===6 || w<=2) assert.deepEqual(light,normal);
    else {
      assert.equal(light[1][1],30);
      assert.equal(light[2][1],30);
      assert.equal(engine.sidePhase(light[1][1],15000).side,"Left");
      assert.equal(normal[1][1],engine.workSeconds(w));
    }
  }
});

import {mergePositions} from "../src/sync.mjs";
test("saved timers merge by workout and propagate completion or discard", () => {
  const a={"1-0":{ms:3000}}, b={"1-2":{ms:4000}};
  assert.deepEqual(mergePositions({},a,b),{positions:{...a,...b},conflicts:[]});
  assert.deepEqual(mergePositions(a,a,b),{positions:b,conflicts:[]});
  assert.deepEqual(mergePositions(a,b,a),{positions:b,conflicts:[]});
});
test("independent changes to the same timer require review", () => {
  const a={"1-0":{ms:3000}}, b={"1-0":{ms:4000}};
  assert.deepEqual(mergePositions({},a,b).conflicts,["1-0"]);
  assert.deepEqual(mergePositions(a,{},b).conflicts,["1-0"]);
  assert.deepEqual(mergePositions(a,b,b).conflicts,[]);
});

test("daily activity combines dated check-ins and custom workouts with known durations", () => {
  const date = "2025-12-31";
  const timed = history.checkIn({results:{}},date,true,610);
  const manual = history.checkIn({results:{}},"2025-12-29",true);
  const preserved = history.checkIn(timed,date,true);
  const zero = history.checkIn({results:{}},"2025-12-30",true,0);
  const records = parse({"1-0":preserved,"1-1":manual,"1-2":{results:{},done:true},"1-3":zero});
  assert.equal(records["1-0"].timerSeconds[date],610);
  const custom = [{date,seconds:180},{date:"2026-01-01",seconds:20},{date:"2025-02-29",seconds:20}];
  assert.deepEqual(JSON.parse(JSON.stringify(history.dailyActivity(records,custom,date))),{
    [date]:{workouts:2,timed:2,seconds:790},
    "2025-12-29":{workouts:1,timed:0,seconds:0},
    "2025-12-30":{workouts:1,timed:1,seconds:0}
  });
  assert.equal(history.checkIn(preserved,date,false).timerSeconds,undefined);
  // An older client can remove a date but retain an unknown timer field.
  const rolledBack = parse({"1-0":{...preserved,workoutDates:[],done:false}});
  assert.equal(history.dailyActivity(rolledBack,[],date)[date],undefined);
  assert.equal(history.checkIn(rolledBack["1-0"],date,true).timerSeconds,undefined);
  assert.throws(()=>parse({"1-0":{...timed,timerSeconds:{[date]:-1}}}));
});
