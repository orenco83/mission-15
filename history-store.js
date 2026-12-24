"use strict";
// Shared with the static PWA. Compile with npm run compile before committing.
var MissionHistory;
(function (MissionHistory) {
    MissionHistory.key = "mission15-v1";
    const mapObject = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
    const scalar = (x) => typeof x === "string" || Number.isFinite(x);
    function localDay(date = new Date()) {
        return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")].join("-");
    }
    MissionHistory.localDay = localDay;
    function validDay(day) {
        if (typeof day !== "string" || !/^[1-9]\d{3}-\d\d-\d\d$/.test(day))
            return false;
        const date = new Date(day + "T00:00:00Z");
        return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
    }
    const validSeconds = (seconds) => typeof seconds === "number" && Number.isSafeInteger(seconds) && seconds >= 0;
    function checkIn(session, day, complete, seconds) {
        if (!validDay(day))
            throw Error("Invalid check-in date");
        const next = { ...session };
        const dates = new Set(session.workoutDates || []);
        const times = { ...session.timerSeconds };
        if (!complete || !dates.has(day))
            delete times[day];
        if (complete && validSeconds(seconds))
            times[day] ??= seconds;
        if (Object.keys(times).length)
            next.timerSeconds = times;
        else
            delete next.timerSeconds;
        if (complete) {
            if (session.done && !dates.size)
                next.undatedMission = true;
            dates.add(day);
        }
        else if (dates.size) {
            dates.delete(day);
        }
        else {
            delete next.undatedMission;
        }
        if (dates.size || session.workoutDates)
            next.workoutDates = [...dates].sort();
        else
            delete next.workoutDates;
        next.done = dates.size > 0 || !!next.undatedMission;
        return next;
    }
    MissionHistory.checkIn = checkIn;
    function consistency(history, today = localDay()) {
        const sessions = {};
        let undated = 0;
        for (const [id, session] of Object.entries(history)) {
            if (!session.done)
                continue;
            if (session.undatedMission || !session.workoutDates?.length)
                undated++;
            for (const day of session.workoutDates || []) {
                (sessions[day] ??= []).push(id);
            }
        }
        // Compare calendar labels, never elapsed local hours across DST.
        const ordinal = (day) => Date.parse(day + "T00:00:00Z") / 86400000;
        let previous = -Infinity, current = 0, best = 0;
        for (const day of Object.keys(sessions).sort()) {
            if (day > today)
                break;
            const n = ordinal(day);
            current = n === previous + 1 ? current + 1 : 1;
            best = Math.max(best, current);
            previous = n;
        }
        if (ordinal(today) - previous > 1)
            current = 0;
        return { sessions, current, best, undated };
    }
    MissionHistory.consistency = consistency;
    function dailyActivity(history, custom, today) {
        const activity = {};
        function add(date, seconds) {
            if (!validDay(date) || date > today)
                return;
            const day = activity[date] ??= { workouts: 0, timed: 0, seconds: 0 };
            day.workouts++;
            if (validSeconds(seconds)) {
                day.timed++;
                day.seconds += seconds;
            }
        }
        for (const session of Object.values(history)) {
            if (!session.done)
                continue;
            for (const date of session.workoutDates || [])
                add(date, session.timerSeconds?.[date]);
        }
        for (const item of custom)
            add(item.date, item.seconds);
        return activity;
    }
    MissionHistory.dailyActivity = dailyActivity;
    function parse(raw, supportsSides) {
        const d = JSON.parse(raw);
        if (!mapObject(d))
            throw Error();
        for (const [id, r] of Object.entries(d)) {
            if (!/^[1-8]-[0-6]$/.test(id) ||
                !mapObject(r) ||
                !mapObject(r.results) ||
                ("done" in r && typeof r.done !== "boolean") ||
                ("workoutDates" in r && (!Array.isArray(r.workoutDates) ||
                    !r.workoutDates.every(validDay) || new Set(r.workoutDates).size !== r.workoutDates.length)) ||
                ("timerSeconds" in r && (!mapObject(r.timerSeconds) ||
                    !Object.entries(r.timerSeconds).every(([date, seconds]) => validDay(date) && validSeconds(seconds)))) ||
                ("undatedMission" in r && typeof r.undatedMission !== "boolean") ||
                ("effort" in r && !scalar(r.effort)))
                throw Error();
            if ("sides" in r) {
                if (!mapObject(r.sides))
                    throw Error();
                for (const [slot, pair] of Object.entries(r.sides)) {
                    const d = Number(id[2]);
                    if (!(d === 6 ? /^[0-6]-0$/ : /^[0-4]-[01]$/).test(slot) ||
                        !supportsSides(d, Number(slot[0])) || !mapObject(pair) ||
                        !Object.entries(pair).every(([side, v]) => ["Right", "Left"].includes(side) && validResult(v)))
                        throw Error();
                }
            }
            for (const [slot, value] of Object.entries(r.results)) {
                if (!(id.endsWith("-6") ? /^[0-6]-0$/ : /^[0-4]-[01]$/).test(slot) ||
                    !scalar(value))
                    throw Error();
            }
            if ("metrics" in r &&
                (!mapObject(r.metrics) ||
                    !Object.entries(r.metrics).every(([k, v]) => ["weight", "waist", "fat"].includes(k) &&
                        typeof v === "number" && Number.isFinite(v) &&
                        v > 0 &&
                        (k !== "fat" || v <= 100))))
                throw Error();
        }
        return d;
    }
    MissionHistory.parse = parse;
    function validResult(v) {
        return (scalar(v) &&
            /^\d+(?:\.\d+)?$/.test(String(v).trim()) &&
            +v <= Number.MAX_SAFE_INTEGER);
    }
    MissionHistory.validResult = validResult;
    function create(storage, supportsSides) {
        const decode = (raw) => parse(raw, supportsSides);
        let snapshot;
        return {
            parse: decode,
            read() {
                snapshot = storage().getItem(MissionHistory.key);
                return decode(snapshot ?? "{}");
            },
            unchanged: () => storage().getItem(MissionHistory.key) === snapshot,
            write(data) {
                const encoded = JSON.stringify(data);
                storage().setItem(MissionHistory.key, encoded);
                snapshot = encoded;
            },
        };
    }
    MissionHistory.create = create;
    MissionHistory.exportJSON = (data) => JSON.stringify(data, null, 2);
    // Opening a workout creates an empty record, even without user input.
    // Never treat a record with unknown extensions as a disposable placeholder.
    function empty(record) {
        return Object.keys(record).every(k => ["results", "done", "sides"].includes(k))
            && !record.done && !Object.keys(record.results).length
            && !Object.keys(record.sides ?? {}).length;
    }
    function canonical(value) {
        if (Array.isArray(value))
            return value.map(canonical);
        if (!mapObject(value))
            return value;
        return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
    }
    function preview(local, incoming) {
        const next = { ...local };
        const conflicts = [];
        let added = 0;
        for (const [id, record] of Object.entries(incoming)) {
            if (empty(record))
                continue;
            if (!local[id] || empty(local[id])) {
                next[id] = record;
                added++;
            }
            else if (JSON.stringify(canonical(local[id])) !== JSON.stringify(canonical(record))) {
                conflicts.push(id);
            }
        }
        return { next, added, conflicts };
    }
    MissionHistory.preview = preview;
})(MissionHistory || (MissionHistory = {}));
