# MISSION 15

## v2.0 foundation

[Prioritized backlog](ROADMAP.md) · [Architecture](ARCHITECTURE.md) · [Cloud and native rollout](CLOUD.md) · [Verification](TEST_PLAN.md)

Use Node 22 or 24. Run `npm ci --ignore-scripts` and `npm test` to compile the shared history module and build dist/web and dist/mobile. The checked-in PWA still works without npm. Accounts and optional sync are limited to the Firebase staging build. See CLOUD.md for owner setup. Progress now offers an additive import for moving between devices or sites. Restore backup remains the full-replacement option.

## Mobile redesign
Choose a week and day on Home, then start a guided session or expand an exercise to review its cue and log results. Settings contains voice, AI preview and offline video options. The new layout uses style.css and locally cached routine illustrations. Workout data and JSON backups still use the existing format.

## v1.3 development preview
Open [the gallery](review.html) and read [REVIEW.md](REVIEW.md) for offline setup and technique review.


## Codex handoff
MISSION 15 is a mobile-first eight-week beginner calisthenics PWA. See AUDIT.md for deployment checks and device limitations. Serve locally with `python3 -m http.server 8000` and open http://localhost:8000. Entry point index.html loads media.js and app.js for media selection and workout logic. The file guided.js adds guided training; manifest.json, icon.svg and sw.js support installation/offline use. Read AGENTS.md, PRODUCT_REQUIREMENTS.md, ARCHITECTURE.md, ROADMAP.md, ASSET_POLICY.md and TEST_PLAN.md before changes. The preview library awaits professional review. Intended live URL: https://orenco83.github.io/mission-15/.

## Regression tests
See [TEST_PLAN.md](TEST_PLAN.md) for local Chromium setup and [AUDIT.md](AUDIT.md) for findings. Bump the worker cache when changing any shell asset.

## Illustrated studies

Open [the gallery](illustrated/index.html) on a local server to view all 27 exercises and the bonus jumping jacks. Follow the Workout link or enable **Show AI exercise previews** and **Use illustrated instructor** in Settings. The workout still uses step jacks. Each illustration is a visual study awaiting professional review.

An explicit style choice in Settings persists on the device. The link `?review=1&illustrated=1` previews illustrations and `?review=1&illustrated=0` previews the original library. Offline demonstrations saves the selected style. Save each style separately if you want both available offline. Remove downloads clears both. Outside guided mode, an unavailable illustration falls back to its original clip or still, then to the schematic.

Run `python render.py` and `python movements.py` in illustrated/ with Pillow and FFmpeg (libx264) installed to rebuild all muted H.264 loops. The three GIF contact sheets synchronize each movement cycle for visual comparison. Use the MP4s to assess timing.

## Side guidance
In guided workouts the illustrated cue follows the video for alternating movements. Shoulder taps start with the right hand. Each tap counts once. Ten total means five per hand. Realistic clips and schematics give a general alternation cue because their timing differs.

Side planks, hip flexor and hamstring stretches, and thoracic rotations use equal right and left halves of the existing interval. The active side clock resets at halfway. A 35-second interval gives each side 17.5 seconds, displayed rounded up. The plank target remains 15 seconds per side. Voice guidance announces the switch when enabled. Skip step skips the whole movement. Preview either side manually in the exercise list or illustrated gallery.

Right and left entries are optional and saved separately. Progress counts rounds with both sides logged or just one side logged. An old combined entry stays visible without assigning it to a side. The timer never infers completed repetitions.

## Home, Explore, Progress and Profile

On staging, start from **Home** or use **Explore** to filter routines and open the 8-week program. Select a routine to see its movements, start immediately or choose it for today. Manual timing and exercise logs remain below the weekly plan on Home. **Profile** opens training preferences, measurements and settings.

### Paused workout recovery

Use **× → Save & exit** to leave a guided workout. Home offers the most recent unfinished session. **Progress → In progress** lists every saved week and routine. Returning to the same week and routine continues its saved position. Each program slot has one timer. Choosing a different slot preserves the others.

**Resume workout** gives you five seconds before the saved clock runs. After 30 minutes away from a strength or cardio routine you can repeat a two-minute warm-up. Discard removes that timer and keeps logged results. Switching away pauses the timer when the browser signals that the page is hidden. If the browser closes abruptly, you may repeat the last second of an interval.

Guest timers stay in this browser. Verified staging users with cloud sync enabled can sync saved positions with their results. Save and exit before switching devices, then use **Sync now** on both in order. JSON backups transfer workout history only.

Choose **Use illustrated instructor** on the workout screen or during a guided exercise. Starting or reopening a guided workout from the illustrated review link also remembers that choice in this browser. Home Screen installations may have separate storage. Select the instructor once inside the installed app if needed. Settings lets you change styles or turn previews off. Technique review remains pending.

During guided preview workouts, video errors switch to the same exercise in an illustrated backup. The offline app shell includes these animations. Removing optional video downloads leaves them available. If the backup also fails, the written cue remains visible.

Guided workouts use the workout Pause and Resume buttons for demonstrations. The next clip can load during warm-up or rest and starts muted in the five-second prep. With reduced motion enabled the guide keeps a still pose. Exercise cards retain video controls for individual review.

On iPhone and iPad, illustrated guided workouts use locally drawn animation frames during prep and work. When the workout is paused, tap Resume to restart both. Reduce Motion keeps the demonstration still.

## Phase 2 shared client
Run `npm ci --ignore-scripts` and `npm test` with Node 24. Commit the generated scheduler.js, history-store.js, history-db.js and progress.js for static deployments. Run `npm run native` to build and copy the offline mobile package into both Capacitor projects. Open android in Android Studio or ios/App/App.xcodeproj in Xcode. These staging projects use com.wiztch.mission15.staging and local guest data. Website account sessions do not transfer into native apps. Use JSON backups for transfer. Signing and store registration are separate.

### Session summary
When the guided or manual timer ends, review timer time, finished and skipped exercise intervals and any shortened breaks or other steps. Timer time includes rests and excludes pauses and skipped time. Only mark a mission complete if you finished it. Leaving without marking preserves your logged results.

Progress shows achievements for 1, 7, 14, 28, 42 and 56 distinct program days marked complete. Repeating a day counts once. Changing a check-in updates your achievements. The detailed timer summary lasts until you leave the session.

### Workout calendar
Open **Progress** and tap a date to see the missions you logged that day. Use the arrows to browse months and **Today** to return. Confirm a guided or manual workout, or use the session check-in. For an already completed mission, choose **Log another workout today** to record a repeat. Unchecking removes today's entry first. If only earlier dates exist, the app asks before removing the latest date.

Each mission can appear once per local day. Several missions on one date still count as one active day. A streak remains current through the day after your last workout. Missing a full day ends the current streak. Rest when you need to. Older undated missions keep their original program credit.

### Phase 4 · Personalized training
Tap the avatar on Home to select a goal, experience, weekly target and optional preferred days. Open **For you** or **Next time** below the weekdays. Preview any suggested routine, then start it when ready. You can always use the original day buttons instead. Skipping setup keeps the original experience.

Suggestions use unfinished missions in the selected program week. Preferred dates move forward when missed and can extend beyond one calendar week. They do not reserve or complete a workout. For example, you can do the Wednesday routine on Friday. The calendar logs Friday when you confirm it, and the Wednesday slot gets program credit.

Training days in weeks 3–8 offer an optional **Lighter** pace of 30 seconds of work and 30 seconds of rest. Select Original before starting to use the standard timing. No need to finish every rep. Stop if movement hurts. The program stays at 15 minutes, including the guided preparation cues.

### Make a custom routine

Open **Explore → Workouts → Create routine**. Add movements from the exercise list or your favorites, arrange their order, and set the work and rest times. The guided player starts with a two-minute warm-up and shows a five-second preview before each exercise.

Use **Save & exit** to continue later from **Progress → Custom workouts**. A paused workout keeps the exercise order and timing it started with. Edits apply to future workouts. Saving the recap records elapsed timer time and finished or skipped intervals in Custom workouts.

Custom routines, paused positions and their history stay on this device under the current profile. The 8-week program uses its existing history, cloud sync and JSON backups.

### Phase 6 · Weekly summary

Open **Progress → Weekly summary** for this calendar week’s workouts, active days and recorded timer time. Use the arrows to browse earlier weeks with history. A day counts once even if you log several workouts. Dated check-ins and saved custom workouts count toward the weekly summary. Program streaks and mission credit still use program history.

Timer time includes rest and comes from saved timer summaries. Earlier program workouts and manual check-ins count as workouts when dated. Program timer totals start with new recap check-ins. Custom workouts and their timer time are available on the device where they were saved.

### Phase 6 · Progress and measurements

Progress opens with your weekly summary and any paused workouts. Expand **Workout history** for the calendar, custom workouts, milestones and exercise records. **Backup & restore** contains the program history transfer tools.

Choose **Log measurements** in Progress or **Measurements** in Profile. Choose a program week, enter any values you track, and tap **Save measurements**. To remove a value, clear its field and save. Tap **Cancel** to leave your saved values as they are. **Measurement history** in the same sheet shows past entries.

Open **Workout history → Activity trends** to compare workouts, active days or recorded timer time across four calendar weeks. **Exercise records** compares logged results from the same workout across program weeks. Log both rounds in at least two weeks to see a trend chart. Missing results leave a gap.

### Optional coaching

Turn on **Profile → My training → Coaching** to see one suggestion on Home. Coaching uses dated program and custom workout logs, recent effort, and any preferred training days or weekly target you set. The switch applies to this profile on this device. You can turn it off at any time.

### Native workout controls

In the iOS or Android build, open **Settings**. Under **Workout controls**, you can turn on vibration cues and keep the screen awake while the timer is running. Expand **Workout reminders**, pick the days and time, then tap **Save reminders** and allow notifications when prompted. **Turn off reminders** removes this app's workout reminders. These choices are stored on the device. Android battery management can delay reminders.
