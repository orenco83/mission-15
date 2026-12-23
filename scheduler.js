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
    MissionScheduler.prepSeconds = 5;
    function workSeconds(week) {
        if (!Number.isInteger(week) || week < 1 || week > 8)
            throw new RangeError("Invalid week");
        return 30 + 5 * Math.floor((week - 1) / 2);
    }
    MissionScheduler.workSeconds = workSeconds;
    function scheduleFor(week, day, targetText) {
        if (!Number.isInteger(day) || !MissionScheduler.plan[day])
            throw new RangeError("Invalid day");
        const work = workSeconds(week);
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
