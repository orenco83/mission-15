// No clock, browser or storage dependencies. Each interval owns its last five seconds.
namespace MissionScheduler {
  export const days = [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ],
    focus = [
      "Upper body",
      "Core & stability",
      "Lower body",
      "Conditioning",
      "Full body",
      "Military endurance",
      "Recovery",
    ];
  export const plan: [string,string][][] = [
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

  export type Step = [label:string, seconds:number, slot?:string, movement?:string];
  export const prepSeconds = 5;
  export function workSeconds(week:number) {
    if (!Number.isInteger(week) || week < 1 || week > 8) throw new RangeError("Invalid week");
    return 30 + 5 * Math.floor((week - 1) / 2);
  }
  export function scheduleFor(week:number, day:number, targetText:(name:string,target:string)=>string): Step[] {
    if (!Number.isInteger(day) || !plan[day]) throw new RangeError("Invalid day");
    const work = workSeconds(week);
    const steps: Step[] = [];
    if (day === 6) {
      plan[6].forEach(([n], i) =>
        steps.push([n, i === 0 ? 180 : 120, i + "-0", n]),
      );
      return steps;
    }
    steps.push(["Warm-up", 120]);
    for (let r = 0; r < 2; r++) {
      plan[day].forEach(([n, t], i) => {
        steps.push(
          ["Round " + (r + 1) + " · " + n + " · " + targetText(n,t), work, i + "-" + r, n],
          ["Rest", 60 - work],
        );
      });
      if (!r) steps.push(["Round recovery", 60]);
    }
    steps.push(["Cool-down", 120]);
    return steps;
  }

  export function leadIn(steps: Step[], idx:number) {
    return !!steps[idx] && !steps[idx][3] && !!steps[idx+1]?.[3];
  }
  export function sidePhase(seconds:number, timeLeftMs:number) {
    const half = seconds * 500;
    const right = timeLeftMs > half;
    return {side: right ? "Right" : "Left", duration: half / 1000,
            seconds: Math.ceil((timeLeftMs - (right ? half : 0)) / 1000)};
  }
  export function advance(steps:Step[], idx:number, end:number, now:number) {
    while (idx < steps.length && now >= end) {
      idx++;
      if (idx < steps.length) end += steps[idx][1] * 1000;
    }
    const timeLeftMs = idx < steps.length ? Math.max(0,end-now) : 0;
    return {idx,end,timeLeftMs,remaining:Math.ceil(timeLeftMs/1000)};
  }

  // Only time removed by a skip is deducted. Pauses never advance the deadline.
  export function summarize(steps: Step[], removed: unknown) {
    if (!Array.isArray(removed) || removed.length !== steps.length) return null;
    let elapsed = 0, finished = 0, skipped = 0, shortened = 0;
    for (const [i,step] of steps.entries()) {
      const ms = removed[i], duration = step[1]*1000;
      if (!Number.isSafeInteger(ms) || ms < 0 || ms > duration) return null;
      elapsed += duration - ms;
      if (step[3]) {
        if (ms) skipped++;
        else finished++;
      } else if (ms) shortened++;
    }
    return {seconds:Math.floor(elapsed/1000), finished, skipped, shortened};
  }
}
