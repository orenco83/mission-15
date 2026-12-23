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
