# Product requirements
## Purpose
15-minute home workouts for beginners, low-impact, no equipment, supplemental to other training. Original personal use; potential commercial distribution is exploratory. Target iPhone PWA.
## Program
8 weeks, 56 sessions. Monday upper body; Tuesday core; Wednesday lower body; Thursday conditioning; Friday full body; Saturday endurance; Sunday recovery. Mon–Sat: 120s warmup, two rounds of five 60s intervals, 60s between rounds, 120s cooldown = 900s. Weeks 1–2 work/rest 30/30, 3–4 35/25, 5–6 40/20, 7–8 45/15. Sunday 900s recovery. Source plan in src/scheduler.ts is canonical for exercise targets until reviewed.
## Existing intended features
Week/day selector, program calendar, timer start/pause/reset, actual results per round, effort and completion, progress charts, personal records, weekly weight/body fat/waist, backup/restore, optional speech, guided screen with current/next exercise and quick logging, offline cache. These are implemented in source but not formally verified.
## v1.3
Replace schematic visuals with original realistic fictional-human movement loops, embedded locally, consistent camera/clothing, full movement and correct technique. Include static start/end or pause option, form cues and low-impact alternatives. Keep fallback for missing/unapproved media; label it. No autoplay audio. Support reduced motion. Do not alter program without approval.
## Future
Adaptive difficulty, date-based schedule, reminders, optional account/cloud sync and Apple Health feasibility. These are proposed, not approved implementation commitments. No medical claims. Stop painful movements; no jumping required.
## Interval controls
After starting, use Skip warm-up or Skip step to advance one interval in either workout view. The next interval gets its full duration. Paused workouts stay paused. Skipping the last step ends the timer and leaves completion manual. Skipping does not change recorded results or future sessions.

## Guided preparation
On training days the final five seconds of the warm-up, rest or round recovery immediately before an exercise display the upcoming movement. This time stays within the existing 900 seconds. The previous result field still belongs to the previous exercise. Skip warm-up or skip a lead-in rest to reach preparation, then use Skip prep to start immediately. Recovery day has consecutive movements without lead-in intervals. Gallery and card playback remains manual. Guided video starts muted where supported and honors Reduce Motion.

## v2.0 foundation
Preserve guest access, offline use, existing records and the raw v1 JSON format. Support user-initiated additive transfer to a separate origin and leave conflicting sessions unchanged. A web build and a bundled mobile asset build must use the same program and media. Login, remote storage, store distribution and any recurring costs are tracked separately in ROADMAP.md.

### E05 consistency
The Progress calendar uses confirmed local dates. Show current and best consecutive active days, monthly active days, and a selected day's missions. Recognize best streaks of 3, 7, 14, 30, 60 and 100 days. A missing full calendar day ends the current streak. Preserve older undated completions without estimating dates. Repeating a program mission on a new date can extend a streak while retaining one program credit.

### Phase 4 · T01, T02, T04
Personalized suggestions remain optional. Goals and experience order existing routines, and the weekly target limits the number shown. A mission completed today or yesterday with a stored effort rating of 8–10 prioritizes recovery and suggests rest. Preferred days assign tentative local dates starting tomorrow when a workout has already been completed today or a high effort was detected. Never auto-start or silently change the selected session.

The optional lighter pace uses the original beginner work and rest intervals. Preserve recovery day, targets, movement identity, preparation time, equal side timing and program history. Original timing is always available. Professional review is still required before adding exercise substitutions or releasing training guidance commercially.
