// Shared with the static PWA. Compile with npm run compile before committing.
namespace MissionHistory {
  export const key = "mission15-v1";
  type SideCheck = (day: number, exercise: number) => boolean;
  type Value = string | number;
  type Session = {
    results: Record<string, Value>;
    sides?: Record<string, Partial<Record<"Right" | "Left", Value>>>;
    effort?: Value;
    done?: boolean;
    workoutDates?: string[];
    undatedMission?: boolean;
    timerSeconds?: Record<string, number>;
    metrics?: Partial<Record<"fat" | "waist" | "weight", number>>;
  };
  type HistoryMap = Record<string, Session>;
  type StoragePort = Pick<Storage, "getItem" | "setItem">;

  const mapObject = (x: unknown): x is Record<string, unknown> =>
    x !== null && typeof x === "object" && !Array.isArray(x);
  const scalar = (x: unknown): x is string | number => typeof x === "string" || Number.isFinite(x);
  export function localDay(date = new Date()) {
    return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),
      String(date.getDate()).padStart(2,"0")].join("-");
  }

  function validDay(day: unknown): day is string {
    if (typeof day !== "string" || !/^[1-9]\d{3}-\d\d-\d\d$/.test(day)) return false;
    const date = new Date(day+"T00:00:00Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === day;
  }

  const validSeconds = (seconds: unknown): seconds is number =>
    typeof seconds === "number" && Number.isSafeInteger(seconds) && seconds >= 0;

  export function checkIn(session: Session, day: string, complete: boolean, seconds?: number): Session {
    if (!validDay(day)) throw Error("Invalid check-in date");
    const next = {...session};
    const dates = new Set(session.workoutDates || []);
    const times = {...session.timerSeconds};
    if (!complete || !dates.has(day)) delete times[day];
    if (complete && validSeconds(seconds)) times[day] ??= seconds;
    if (Object.keys(times).length) next.timerSeconds = times;
    else delete next.timerSeconds;
    if (complete) {
      if (session.done && !dates.size) next.undatedMission = true;
      dates.add(day);
    } else if (dates.size) {
      dates.delete(day);
    } else {
      delete next.undatedMission;
    }
    if (dates.size || session.workoutDates) next.workoutDates = [...dates].sort();
    else delete next.workoutDates;
    next.done = dates.size > 0 || !!next.undatedMission;
    return next;
  }

  export function consistency(history: HistoryMap, today = localDay()) {
    const sessions: Record<string,string[]> = {};
    let undated = 0;
    for (const [id,session] of Object.entries(history)) {
      if (!session.done) continue;
      if (session.undatedMission || !session.workoutDates?.length) undated++;
      for (const day of session.workoutDates || []) {
        (sessions[day] ??= []).push(id);
      }
    }
    // Compare calendar labels, never elapsed local hours across DST.
    const ordinal = (day:string) => Date.parse(day+"T00:00:00Z") / 86400000;
    let previous = -Infinity, current = 0, best = 0;
    for (const day of Object.keys(sessions).sort()) {
      if (day > today) break;
      const n = ordinal(day);
      current = n === previous+1 ? current+1 : 1;
      best = Math.max(best,current);
      previous = n;
    }
    if (ordinal(today)-previous > 1) current = 0;
    return {sessions,current,best,undated};
  }

  export function dailyActivity(history: HistoryMap, custom: {date: string, seconds: number}[], today: string) {
    const activity: Record<string, {workouts:number, timed:number, seconds:number}> = {};
    function add(date: string, seconds?: number) {
      if (!validDay(date) || date > today) return;
      const day = activity[date] ??= {workouts:0,timed:0,seconds:0};
      day.workouts++;
      if (validSeconds(seconds)) {
        day.timed++;
        day.seconds += seconds;
      }
    }
    for (const session of Object.values(history)) {
      if (!session.done) continue;
      for (const date of session.workoutDates || []) add(date,session.timerSeconds?.[date]);
    }
    for (const item of custom) add(item.date,item.seconds);
    return activity;
  }

  export function parse(raw: string, supportsSides: SideCheck): HistoryMap {
    const d: unknown = JSON.parse(raw);
    if (!mapObject(d)) throw Error();
    for (const [id, r] of Object.entries(d)) {
      if (
        !/^[1-8]-[0-6]$/.test(id) ||
        !mapObject(r) ||
        !mapObject(r.results) ||
        ("done" in r && typeof r.done !== "boolean") ||
        ("workoutDates" in r && (!Array.isArray(r.workoutDates) ||
          !r.workoutDates.every(validDay) || new Set(r.workoutDates).size !== r.workoutDates.length)) ||
        ("timerSeconds" in r && (!mapObject(r.timerSeconds) ||
          !Object.entries(r.timerSeconds).every(([date,seconds])=>validDay(date) && validSeconds(seconds)))) ||
        ("undatedMission" in r && typeof r.undatedMission !== "boolean") ||
        ("effort" in r && !scalar(r.effort))
      )
        throw Error();
      if ("sides" in r) {
        if (!mapObject(r.sides)) throw Error();
        for (const [slot, pair] of Object.entries(r.sides)) {
          const d = Number(id[2]);
          if (!(d === 6 ? /^[0-6]-0$/ : /^[0-4]-[01]$/).test(slot) ||
              !supportsSides(d, Number(slot[0])) || !mapObject(pair) ||
              !Object.entries(pair).every(([side, v]) =>
                ["Right","Left"].includes(side) && validResult(v))) throw Error();
        }
      }
      for (const [slot, value] of Object.entries(r.results)) {
        if (
          !(id.endsWith("-6") ? /^[0-6]-0$/ : /^[0-4]-[01]$/).test(slot) ||
          !scalar(value)
        )
          throw Error();
      }
      if (
        "metrics" in r &&
        (!mapObject(r.metrics) ||
          !Object.entries(r.metrics).every(
            ([k, v]) =>
              ["weight", "waist", "fat"].includes(k) &&
              typeof v === "number" && Number.isFinite(v) &&
              v > 0 &&
              (k !== "fat" || v <= 100),
          ))
      )
        throw Error();
    }
    return d as HistoryMap;
  }
  export function validResult(v: unknown) {
    return (
      scalar(v) &&
      /^\d+(?:\.\d+)?$/.test(String(v).trim()) &&
      +v <= Number.MAX_SAFE_INTEGER
    );
  }

  export function create(storage: () => StoragePort, supportsSides: SideCheck) {
    const decode = (raw: string) => parse(raw, supportsSides);
    let snapshot: string | null;
    return {
      parse: decode,
      read() {
        snapshot = storage().getItem(key);
        return decode(snapshot ?? "{}");
      },
      unchanged: () => storage().getItem(key) === snapshot,
      write(data: HistoryMap) {
        const encoded = JSON.stringify(data);
        storage().setItem(key, encoded);
        snapshot = encoded;
      },
    };
  }

  export const exportJSON = (data: HistoryMap) => JSON.stringify(data, null, 2);

  // Opening a workout creates an empty record, even without user input.
  // Never treat a record with unknown extensions as a disposable placeholder.
  function empty(record: Session) {
    return Object.keys(record).every(k => ["results", "done", "sides"].includes(k))
      && !record.done && !Object.keys(record.results).length
      && !Object.keys(record.sides ?? {}).length;
  }

  function canonical(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(canonical);
    if (!mapObject(value)) return value;
    return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
  }

  export function preview(local: HistoryMap, incoming: HistoryMap) {
    const next = { ...local };
    const conflicts: string[] = [];
    let added = 0;
    for (const [id, record] of Object.entries(incoming)) {
      if (empty(record)) continue;
      if (!local[id] || empty(local[id])) {
        next[id] = record;
        added++;
      } else if (JSON.stringify(canonical(local[id])) !== JSON.stringify(canonical(record))) {
        conflicts.push(id);
      }
    }
    return { next, added, conflicts };
  }
}
