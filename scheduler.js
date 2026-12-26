"use strict";
// No clock, browser or storage dependencies. Each interval owns its last five seconds.
var MissionScheduler;
(function (MissionScheduler) {
    MissionScheduler.days = [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
    ], MissionScheduler.focus = [
        "Upper body",
        "Core & stability",
        "Lower body",
        "Conditioning",
        "Full body",
        "Military endurance",
        "Recovery",
    ];
    MissionScheduler.plan = [
        [
            ["Push-ups", "6–10 reps"],
            ["Shoulder taps", "10 total"],
            ["Prone Y-T raises", "8 total"],
            ["Wall push-ups", "10 reps"],
            ["Forearm plank", "20 sec"],
        ],
        [
            ["Dead bugs", "8/side"],
            ["Bird dogs", "8/side"],
            ["Glute bridges", "12 reps"],
            ["Side plank", "15 sec/side"],
            ["Heel taps", "16 total"],
        ],
        [
            ["Bodyweight squats", "12 reps"],
            ["Reverse lunges", "6/leg"],
            ["Glute bridges", "15 reps"],
            ["Calf raises", "15 reps"],
            ["Wall sit", "20 sec"],
        ],
        [
            ["High-knee march", "30 sec"],
            ["Step jacks", "30 sec"],
            ["Shadow boxing", "30 sec"],
            ["Slow mountain climbers", "20 sec"],
            ["Standing cross-body crunches", "30 sec"],
        ],
        [
            ["Push-ups", "8 reps"],
            ["Bodyweight squats", "12 reps"],
            ["Bird dogs", "6/side"],
            ["Glute bridges", "12 reps"],
            ["Forearm plank", "25 sec"],
        ],
        [
            ["Step-back burpees", "5 reps"],
            ["Push-ups", "8 reps"],
            ["Bodyweight squats", "15 reps"],
            ["High-knee march", "30 sec"],
            ["Forearm plank", "30 sec"],
        ],
        [
            ["Easy walking", "3 min"],
            ["Cat-cow", "2 min"],
            ["Hip flexor stretch", "1 min/side"],
            ["Hamstring stretch", "1 min/side"],
            ["Thoracic rotations", "1 min/side"],
            ["Shoulder mobility", "2 min"],
            ["Deep breathing", "2 min"],
        ],
    ];
    // Ranked program slots only. The user's selection owns the actual session.
    const ranking = {
        "Build consistency": [[1, 6, 2, 0, 3, 4, 5], [4, 6, 1, 2, 0, 3, 5], [4, 3, 1, 6, 2, 0, 5]],
        "Get stronger": [[2, 1, 6, 0, 4, 3, 5], [0, 2, 6, 1, 4, 3, 5], [4, 0, 2, 1, 6, 5, 3]],
        "Improve mobility": [[6, 1, 2, 0, 4, 3, 5], [6, 2, 1, 4, 0, 3, 5], [6, 1, 4, 2, 0, 3, 5]],
        "Feel more energized": [[3, 6, 1, 2, 4, 0, 5], [3, 4, 6, 2, 1, 0, 5], [3, 5, 6, 4, 2, 1, 0]]
    };
    function recentTraining(history, today) {
        const recent = Object.values(history).filter(entry => entry.done && entry.workoutDates?.some(date => {
            const gap = Date.parse(today) - Date.parse(date);
            return gap >= 0 && gap <= 86400000;
        }));
        const hard = recent.some(entry => Number(entry.effort) >= 8 && Number(entry.effort) <= 10);
        return { hard, trainedToday: recent.some(r => r.workoutDates?.includes(today)) };
    }
    MissionScheduler.recentTraining = recentTraining;
    function recommend(profile, week, history, today) {
        const level = ["Just starting", "Returning", "Experienced"].indexOf(profile.level);
        const order = ranking[profile.goal]?.[level];
        if (!order || !Number.isInteger(profile.target) || profile.target < 1 || profile.target > 7)
            throw Error("Invalid training preferences");
        const open = order.filter(d => !history[week + "-" + d]?.done);
        const remaining = Math.max(0, profile.target - (7 - open.length));
        const { hard, trainedToday } = recentTraining(history, today);
        const picks = hard && open.includes(6) ? [6, ...open.filter(d => d !== 6)] : open;
        const easier = hard || level === 0 || (level === 1 && week > 4);
        return { picks: picks.slice(0, remaining), hard, easier, trainedToday };
    }
    MissionScheduler.recommend = recommend;
    // Use local weekday preferences with civil dates so DST cannot move a slot.
    function trainingDates(today, preferred, count, defer) {
        if (!preferred.length)
            return [];
        const dates = [];
        const start = Date.parse(today);
        for (let offset = defer ? 1 : 0; dates.length < count && offset <= 49; offset++) {
            const date = new Date(start + offset * 86400000);
            if (preferred.includes((date.getUTCDay() + 6) % 7))
                dates.push(date.toISOString().slice(0, 10));
        }
        return dates;
    }
    MissionScheduler.trainingDates = trainingDates;
    MissionScheduler.prepSeconds = 5;
    function workSeconds(week) {
        if (!Number.isInteger(week) || week < 1 || week > 8)
            throw new RangeError("Invalid week");
        return 30 + 5 * Math.floor((week - 1) / 2);
    }
    MissionScheduler.workSeconds = workSeconds;
    function scheduleFor(week, day, targetText, lighter = false) {
        if (!Number.isInteger(day) || !MissionScheduler.plan[day])
            throw new RangeError("Invalid day");
        const standard = workSeconds(week);
        const work = lighter ? 30 : standard;
        const steps = [];
        if (day === 6) {
            MissionScheduler.plan[6].forEach(([n], i) => steps.push([n, i === 0 ? 180 : 120, i + "-0", n]));
            return steps;
        }
        steps.push(["Warm-up", 120]);
        for (let r = 0; r < 2; r++) {
            MissionScheduler.plan[day].forEach(([n, t], i) => {
                steps.push(["Round " + (r + 1) + " · " + n + " · " + targetText(n, t), work, i + "-" + r, n], ["Rest", 60 - work]);
            });
            if (!r)
                steps.push(["Round recovery", 60]);
        }
        steps.push(["Cool-down", 120]);
        return steps;
    }
    MissionScheduler.scheduleFor = scheduleFor;
    function leadIn(steps, idx) {
        return !!steps[idx] && !steps[idx][3] && !!steps[idx + 1]?.[3];
    }
    MissionScheduler.leadIn = leadIn;
    function sidePhase(seconds, timeLeftMs) {
        const half = seconds * 500;
        const right = timeLeftMs > half;
        return { side: right ? "Right" : "Left", duration: half / 1000,
            seconds: Math.ceil((timeLeftMs - (right ? half : 0)) / 1000) };
    }
    MissionScheduler.sidePhase = sidePhase;
    function advance(steps, idx, end, now) {
        while (idx < steps.length && now >= end) {
            idx++;
            if (idx < steps.length)
                end += steps[idx][1] * 1000;
        }
        const timeLeftMs = idx < steps.length ? Math.max(0, end - now) : 0;
        return { idx, end, timeLeftMs, remaining: Math.ceil(timeLeftMs / 1000) };
    }
    MissionScheduler.advance = advance;
    // Only time removed by a skip is deducted. Pauses never advance the deadline.
    function summarize(steps, removed) {
        if (!Array.isArray(removed) || removed.length !== steps.length)
            return null;
        let elapsed = 0, finished = 0, skipped = 0, shortened = 0;
        for (const [i, step] of steps.entries()) {
            const ms = removed[i], duration = step[1] * 1000;
            if (!Number.isSafeInteger(ms) || ms < 0 || ms > duration)
                return null;
            elapsed += duration - ms;
            if (step[3]) {
                if (ms)
                    skipped++;
                else
                    finished++;
            }
            else if (ms)
                shortened++;
        }
        return { seconds: Math.floor(elapsed / 1000), finished, skipped, shortened };
    }
    MissionScheduler.summarize = summarize;
})(MissionScheduler || (MissionScheduler = {}));
