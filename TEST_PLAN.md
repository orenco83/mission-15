# Test plan
Chromium regression suite available. Real device checks remain pending.
## Automated
Verify 56 sessions, unique exercise inventory, every schedule totals 900s, correct work/rest by week, recovery durations, timer pause/resume/reset and completion with fake clock. Verify guided transitions, quick logging across intervals, final result entry, five-second warning once per interval, voice off, navigation while timer active. Test valid/invalid results, personal records, charts, metrics, completion counts, storage reload and backup roundtrip including legacy data, malformed backup rejection.
## Browser and device
Run desktop Chromium and mobile viewport tests; real iPhone Safari and installed PWA manual tests. Check touch targets, safe areas, scrolling, reduced motion, keyboard input, speech permissions, background/lock limitations, offline cold start after cache priming, service worker upgrade without losing data, icon and manifest. Test missing media fallback and playback offline.
## Media
Verify every exercise matches plan, loops correctly, has accessible description and provenance, no logos or third-party footage. Obtain qualified technique review before commercial release.
## Release gate
Record test commands/results, device/browser versions, failures and known limitations. Verify GitHub Pages deployment URL and version. Do not report unexecuted tests as passed. Preserve user data; use synthetic fixtures only.
## Running locally
From the repository root with Python 3.12, install Playwright in a virtual environment. Set CHROMIUM to an executable path if needed. The suite uses system chromium when available, otherwise the Playwright browser.

```sh
python -m pip install playwright
python -m playwright install chromium
python -m unittest -v
```

The default upgrade fixture uses a different cache version of the current worker. To exercise the original worker with the current shell, use a full clone and run

```sh
old_worker=$(mktemp)
git show 2aec713:sw.js > "$old_worker"
OLD_WORKER="$old_worker" python -m unittest -v
```

Tests serve a temporary copy on loopback under /mission-15/. Each test uses isolated browser storage. Clock and speech tests simulate time and speech synthesis. Record physical device results separately.

## v1.3 media checks
Run the default suite and repeat with the deployed baseline worker by replacing 2aec713 with 938b3b1 in the worker fixture command. The initial media checks passed 15 tests on Chromium 156 with Playwright 1.62. The additional tests check gallery navigation, all plan entries in both views, approval gating, offline video playback and image decoding, byte ranges (206 and 416), pausing and deletion without history loss. Playback tests verify decoding and transport only. See REVIEW.md for remaining physical device and movement checks.

The interval skip update passed all 16 Chromium tests, including running and paused skips, guided logging, recovery and manual completion.

The guided prep update passed all 18 Chromium tests. Additional coverage includes muted autoplay, preserving a manual pause across the prep boundary, timer resume, reduced motion, blocked playback, logging and skipping prep. Verify actual iPhone playback in normal and Low Power Mode.

## Mobile redesign
All 20 Chromium tests passed locally with python -m unittest -v. The mobile layout test covers day selection, exercise expansion and horizontal overflow at 320 and 390 pixels. On physical iPhone Safari and installed mode, check safe areas, keyboard access during logging, autoplay, audio and offline reopening.

## Illustrated prototypes
`test_illustrated` checks all three gallery loops, the guided prep transition, an error-triggered fallback and the step-jack exclusion. On iPhone check inline autoplay, reduced motion, replay at loop boundaries, offline fallback and returning to ordinary workouts. Review all poses with a qualified professional before release.

## Full illustrated library
The gallery test now starts each of the 27 exercises plus the separate jumping-jack bonus and checks both MP4 and PNG fallback paths. The illustrated offline test checks persistence, all 27 byte range requests, guided playback and switching back. On a physical iPhone check inline playback, the native movement picker, reduced motion, and reopening after downloading each style.

## Side guidance
Test a paused 35-second side plank on either side of 17.5 seconds, a single speech cue, the three two-minute recovery exercises, animation direction, skips, alternating labels, partial and paired entries and JSON round trips with legacy results. On device check voice timing, inline media controls in both orientations, and switching the physical support side safely.

## v2.0 foundation verification

See CLOUD.md for installation and build order. On Node 24.22.3, Python 3.12, Playwright 1.62.0 and Chromium 156.0.8078.79 on Linux the following checks passed locally.

| Command | Result |
|---|---|
| npm test | TypeScript strict compilation, two builds, 4 Node tests passed |
| python scripts/check_builds.py | Passed cross-origin export, missing-session import, reload, bundled guided playback and worker separation |
| python -m unittest -v | 26 passed, including canceled and repeated imports, stale-tab detection, quota failure, legacy restore and offline upgrade |

The browser smoke check uses local HTTP origins. Firebase Hosting emulator and cloud deploy, real accounts, native projects, signing, physical devices and store distribution were untested at this foundation checkpoint. See the staging results below. Run the full suite again for any change to history-store.js or service worker caching.

## Staging accounts

Use Java 25, Firebase CLI 16, Python Playwright, Chromium and Node 24. Use an emulator-only project ID. Never substitute live credentials.

```sh
npm ci --ignore-scripts
npm test
GITHUB_SHA=$(git rev-parse HEAD) node scripts/stage.mjs
firebase emulators:exec --project demo-mission15 --only auth,firestore,hosting "python scripts/check_accounts.py"
```

The account check uses two independent browser contexts and a simulated Google provider. It checks guest isolation, verification, denied reads by unverified and unrelated users, invalid revisions, guest copy, nickname sync, concurrent conflict cancellation, reset request, deletion, offline edits and reconnection. Repeat the provider and two-device workflow on real staging once owner configuration is complete.

### Staging Google OAuth check
After packaging staging, run `python scripts/check_google_callback.py --candidate` against the live Firebase configuration. After deployment run the same command without the flag. This checks the callback URL and the actual Google sign-in screen without submitting credentials. Firebase's emulator cannot check Google's OAuth client redirect allowlist. Keep the public web.app origin and Firebase-provided firebaseapp.com authDomain distinct. Complete a real sign-in separately on a test device.

### Staging evidence through PR #11

The account emulator suite passed with simulated users. The live OAuth smoke check reached Google’s sign-in screen. The owner separately confirmed successful Google web sign-in on staging. Device and OS were not recorded. This confirms only the web sign-in portion of A05.

Pending S01, S02 and A03 checks include a Hosting rollback rehearsal, physical phone testing and a two-device sync test with an offline restart. Record each result with the deployed commit, device, OS, browser or installed mode, steps and observed outcome. Use synthetic workout data and omit account identifiers.

### Phase 1 recovery and account verification

Local Firebase emulators passed scripts/check_accounts.py with two isolated Chromium contexts. Checks included password replacement and rejection of the previous password, signing back in, account and cloud document removal, local account key removal, guest isolation, conflict cancellation, denied access and server verification of an offline edit after reload. These checks use simulated identities.

Physical checks pending on iPhone Safari, Home Screen and Android Chrome. Record device, OS, browser mode and staging build for each outcome.

1. Start a guided side hold, rotate, lock and unlock. Confirm the timer stays paused and the side is correct. Repeat after a call interruption.
2. Close the app mid-session, reopen offline and resume. Check the step, side, remaining time and logged values. Repeat in manual mode and discard the timer.
3. Sync synthetic results across two devices. Edit offline, close completely, reopen and reconnect. Confirm one copy on the other device. Check sign-out isolation, reset email delivery and deletion using a disposable test account.
4. Test a staging upgrade during a paused workout and rehearse Hosting rollback. Check the build identifier, cached playback and retained history.

Local verification passed 5 Node tests, the cross-origin build check and all 28 Chromium regressions. Coverage includes restoring guided and manual intervals paused, discard without history loss, invalid checkpoints, completion cleanup and a 320-pixel layout.

S01 and S04 on staging b6c028d passed a delayed byte comparison, mobile Chromium offline reload, landscape layout, explicit resume and Google callback checks. The first immediate HTML comparison failed after Firebase published. The revised workflow passed Bash syntax and simulated stale-then-current and persistently stale responses. It still requires an exact match.

S02/S03 instructor relaunch regression. Reproduced the loss of illustrated playback on staging 4f2474a when returning via the plain URL. Locally 29 Chromium and 5 Node tests passed. Relaunch, layout and in-workout selection passed again after styling. Verify the Home Screen storage boundary separately on physical iOS.

S02/S03 guided playback. An iPhone screenshot showed the unavailable video schematic for shoulder taps on staging. A separate HTTP probe received a full movie for a two-byte request. The exact phone failure remains unconfirmed. Passed 30 Chromium regressions and 5 Node tests locally. Offline mobile Chromium rendered moving backup frames for all 27 unique guided exercises without downloaded videos. Verify shoulder taps on the affected iPhone online and offline after the new worker activates.

S02 follow-up. The first CI run timed out waiting for the browser to signal failure. Simulate a media error explicitly and test a separate stalled first frame. Allow normal open-ended streams to pass through without buffering. All 31 Chromium cases passed locally, including both failure modes.

S02 guided display. Owner confirmed the previous stick-figure issue resolved on iPhone with staging 234ba04 and reported a transient player overlay. The inline update passed 31 Chromium regressions and 5 Node tests locally. Mobile Chromium verified push-ups and shoulder taps reuse preloaded clips across prep, pause, resume and work. Verify the initial overlay is gone on a physical iPhone in normal and Low Power Mode. Check reduced motion and confirm exercise cards retain controls.

S02 iPhone autoplay. A screenshot on c5cf768 showed a native play button and Resume during Bird dogs prep. The cause of the pause is unknown. Local checks passed 32 Chromium regressions and 5 Node tests. Mobile Chromium with an iPhone user agent animated all 27 guided illustrations without a player and passed Bird dogs prep, pause, resume and work. The owner confirmed autoplay works on a physical iPhone with staging 48dce68. OS version and power settings were unspecified. Verify Low Power Mode, installed mode and a static pose with Reduce Motion enabled separately.

### A03 and S04 · Offline restart and two-device sync

Passed locally against the staging package built from a675a1f using Firebase Auth, Firestore and Hosting emulators. Run the staging accounts command above to repeat. The test closes a persistent Chromium browser during an offline guided interval. A second browser records another session before the first restarts offline. The original browser recovers the correct account, session, step and paused timer without marking completion. After reconnecting, resuming and exiting the guide, automatic sync merges both edits. The second browser uses Sync now to retrieve the first edit. Its timer remains empty. Repeating sync leaves the server revision and history unchanged. The existing conflict, isolation, password reset, deletion and Google simulator checks also passed.

A browser close permits orderly shutdown. Forced process termination on physical hardware and live cross-device sync still require the physical checks above. The timer is local to its device. Only logged workout data should transfer.

A03 owner confirmed cross-device sync on staging 7cc0469. This confirms ordinary history transfer. Offline forced termination on physical devices remains open.

S02/S03 instructor consistency. Verified the mirrored side plank frame from the iOS sheet and compared all 28 MP4s with the prior release using ffprobe. Dimensions, duration, frame rate and frame count were unchanged. The offline upgrade regression seeds an outdated illustrated download and checks that it is replaced while other downloads and workout history survive.
Local results were 32 passing Chromium regressions and 5 passing Node tests.

S02/S03 color follow-up. The owner still saw a difference with 1f4cc8e. The prior render retained asymmetric highlights and garment shading. Direct lossless WebP rendering now gives identical RGB values at the four tested limb positions across 40 side plank frames. The new pixel check passed separately alongside 32 existing browser regressions and 5 Node tests. Firebase Hosting emulator /latest passed 27 offline movements in Chromium with an iPhone user agent. Check side plank on the affected physical device after deployment.

S05 checked public DNS before provisioning. GoDaddy nameservers handle wiztch.com. The staging hostname returned NXDOMAIN. Verify DNS and HTTPS after setup, then repeat Google sign-in and history transfer using synthetic data.

### Phase 2 shared client
C01–C03 passed 6 Node tests including every interval boundary and all 56 schedules, the two-origin transfer check, 33 existing Chromium cases and a separate React measurement edit, clear and reload test. Capacitor sync succeeded locally for iOS and Android. Native compilation runs in the native staging workflow. Verify offline first launch, signed-out playback, background recovery and safe areas on physical hardware before distribution. The owner confirmed S02 instructor colors on iPhone with 253d020.

### C04 migration
Passed 35 Chromium regressions and 6 Node tests, the separate-origin import and bundled playback check, and the three Firebase emulator scenarios. The new migration case verifies exact JSON including an extension field, serialized saves, removal of the extra copy, reload from legacy storage and removal after the source key disappears. The account test checks IndexedDB removal on deletion. Capacitor sync copied all 98 mobile files to both projects unchanged, adding two empty Cordova compatibility files per platform. Physical storage eviction and upgrades remain open.

S05 Firebase Hosting accepted staging.mission15.wiztch.com and returned HOST_UNHOSTED and OWNERSHIP_MISSING before DNS setup. The required CNAME is recorded in CLOUD.md.

### Shared client deployment
On staging 699a343 a clean mobile Chromium profile loaded legacy JSON, displayed the expected Monday total in React, saved a new measurement, verified the IndexedDB copy byte for byte, then relaunched offline with both values intact. All 56 schedules and the prep transition passed. Android assembleDebug passed for b7825a2. The initial macOS 15 runner remained queued. The native workflow now targets the latest standard macOS runner and runs on dependency, storage and packaging changes. Check the native workflow for compilation results before device tests.

Final Phase 2 staging check on 739346b. GitHub Actions run 51242033335 passed Android assembleDebug and Xcode Debug for the generic iOS simulator with signing disabled. Firebase staging run 51242033130 passed. The live mobile Chromium test repeated the legacy import, progress, measurement persistence, offline restart, scheduler and prep checks successfully. Neither native job installed an app on a physical phone or distributed binaries. Public DNS still returned NXDOMAIN for staging.mission15.wiztch.com.

### S05 Wiztch verification on 739346b
The public CNAME matched mission15-staging.web.app. HTTPS returned the correct staging build and Firebase project settings. The staging infrastructure workflow verified the exact Auth domain and preservation of previous entries. Seven infrastructure and three bootstrap tests passed. Both forms of python scripts/check_google_callback.py (with and without --wiztch) reached Google’s account screen. A clean mobile Chromium profile exported a synthetic guest record from the original site, confirmed separate storage, imported the missing session at the Wiztch address and reopened it offline with guided animation. Real Google login and account sync on the new hostname still require a user test.

S05 correction. The earlier HTTPS check ran behind a TLS proxy. An iPhone reported NET_ERR_CERT_COMMON_NAME_INVALID. Verify a trusted chain and exact hostname on an independent runner. Never bypass a certificate warning.

### E01–E03 dashboard and profile
Local branch checks passed. npm test passed 6/6 foundation tests. scripts/check_builds.py passed separate origin backup transfer, reload and bundled guided video. Chromium passed all 36 unittest regressions. The new 320px test covers skip, reload, returning to setup, avatar, greeting escaping, goals, experience, empty week, a met target, changing weeks, editing weight while retaining waist and starting with one tap. Inspected the 390×844 dashboard and profile sheet. Capacitor sync completed for both platforms.

Firebase Auth, Hosting and Firestore emulators passed scripts/check_accounts.py with synthetic accounts. The guest greeting was absent after registration. The signed-in greeting disappeared on logout and returned after login. Deletion left no keys for that user. Offline restart, conflict, denied access and simulated Google sign-in checks passed.

Pending on devices and staging — follow the PR's workflow for S05 TLS and deploy results. Check real login and optional sync on the new origin, guest transfer from the original origin, physical iPhone and Android, large text, screen readers, installed offline launch and native builds with these changes. Use synthetic data only. Production unchanged.

### E04 session summary and achievements
Local checks passed for all seven foundation tests, the initial 38-test Chromium suite, cross-origin backup transfer, bundled playback and Capacitor sync for both projects. The three focused recap tests passed after the copy update, including the additional legacy checkpoint and stale storage case. The staging workflow runs all 39 tests together.

A simulated 375px mobile session skipped the warm-up and prep and skipped an exercise after ten seconds. The recap showed 12m 40s, nine finished intervals and one skipped interval. Explicit confirmation earned one milestone that survived offline reload. Automated cases cover guided restart after a paused skip, all seven recovery intervals skipped, a full replay without duplicate credit, a pre-upgrade checkpoint without skip history and refusal to overwrite a newer local record.

Pending physical checks include VoiceOver and TalkBack focus order at the last transition, large text, installed offline resume and native builds. Confirm the recap remains readable with the final quick entry open. Track live deployment and smoke checks in the E04 staging PR. Production remains unchanged.

### E05 calendar and streaks
Nine local foundation checks passed, including leap days, year boundaries, DST labels, gaps, duplicate prevention, malformed dates and sync after undo. Cross-origin backup transfer and packaged playback passed. Capacitor sync completed on both projects. The Firebase emulator suite passed, including a dated guest mission imported to an account and verified on another browser.

The first 41-test Chromium run exposed two ambiguous test selectors. The repeat action now targets its button and the records assertion targets Personal records. Both and the 320px midnight test passed together after those corrections. See the E05 PR for the complete staging workflow result. In a 390px Chromium session using Los Angeles time, the calendar displayed March 9 when UTC was March 10, counted four consecutive days across the spring DST change and retained five active dates offline.

Pending physical verification includes iPhone and Android near midnight, backgrounding, travel, enlarged text, screen readers, and real account sync on the custom domain. Use test data only on staging. No production migration.

### S02/S03 exercise card playback
Local foundation checks passed 9/9 and Chromium regressions passed 43/43. The two focused playback tests also passed after final styling and label handling. With an iPhone user agent, a plain launch with only the preview preference stored showed the animated Bodyweight squats card. All 27 distinct movements drew advancing frames offline after the shell was cached. Tests cover native media failure, independent pause, collapse, switching to guided mode, Reduce Motion, alternating cues and preview opt-out.

Physical Safari and installed mode remain pending. Launch the plain staging origin with illustrated previews enabled, select Wednesday, expand Bodyweight squats and check animation and pause. Repeat after a cold launch, with Low Power Mode and with Reduce Motion. Verify the first frame remains visible until Play with Reduce Motion. Check the staging PR for deployment evidence. Production unchanged.

### Phase 4 · T01, T02, T04
Local final results were 12/12 foundation checks and 45/45 Chromium regressions. Initial offline tests targeted all disclosure menus and were corrected to select Downloads. Training checks cover four goals, three levels, dated high effort versus stale and undated records, goal met, missed dates, older profiles, original timing restoration, and all 56 schedules at 900 seconds. A 320px test selected preferred days, previewed a lighter Week 7 session, restored 25 seconds of a 30-second rest after reload and checked the recovery suggestion.

Packaged web/mobile transfer, video checks, Firebase emulator account suite and Capacitor sync passed locally during development. See the staging PR for live verification. Pending physical checks include VoiceOver and TalkBack, local date rollover, offline relaunch, original and lighter side timing, and account switches. Exercise substitution requires professional review. Production unchanged.

### UX01 · Mobile design review

Local checks passed with 12/12 npm tests. A normal build after staging removed the preview from web output and kept it out of mobile output. Rebuilt staging with GITHUB_SHA set to the current commit and ran `python scripts/check_ux.py` with Playwright Chromium. All five screens fit horizontally at 320×667, 390×844 and 430×932. The Home action cleared the navigation bar. The interaction check passed for sample name editing, start, skip, animated frames, pause, resume, exit, filtering, choosing Recovery, empty local and session storage, and resetting on reload.

For a deployed build, run `python scripts/check_ux.py https://staging.mission15.wiztch.com/preview/`. Record live results in the PR. Pending physical iPhone Safari review of safe areas, text scaling, voice cues and ease of navigation. Account integration, persistence and offline use belong to UX02.

### UX02 and UX03 · Integrated navigation and workout recovery

Local verification passed 14 JavaScript tests and 47 Chromium regression tests. The build check passed for separate origins, JSON backup transfer, reload and bundled guided playback. The Firebase Auth, Firestore and Hosting emulator checks passed for guest and account isolation, offline restart, cross-device paused position sync, history merge and repeated sync. Mobile Chromium smoke testing passed for switching between two workouts, reloading, finding saved sessions in Progress and resuming. Regression tests also verified exact remaining time, preserved rep logs, the optional warm-up and completion of one workout while keeping the other available.

Pending physical iPhone and Android testing, screen reader and large text checks, and live signed-in sync on two devices.

### UX02 · Home weekday dates

Local Chromium at 320 pixels passed the weekday-date regression across December 31 and January 1. It checked today's indicator, selecting Friday, marking its program session complete, switching program weeks and horizontal fit. All 14 JavaScript tests passed locally. Physical iPhone Safari confirmation remains pending.

### S01 · Staging rollback rehearsal

A local rehearsal served two staging packages at one origin and switched from the first to the second and back. At all three points, Chromium opened the expected cached build offline, found a saved guided workout and its logged reps, and resumed illustrated playback. The Firebase workflow runs the same browser checks against immutable Hosting releases on a one-hour preview channel. See the rehearsal PR for the hosted result. Physical device checks remain open.

### S02 · Staging mobile browser checks

Build dd45924 on the Wiztch staging domain passed exercise-card playback, guided animation after skipping the warm-up, landscape sizing, 320-pixel layout with enlarged controls, saving two sessions and exact workout recovery in Android-sized Chromium and iPhone-sized WebKit 26.5 on Linux.

Chromium passed offline relaunch using the same browser profile after closing the browser. WebKit recovered the sessions after an online browser restart and continued illustrated playback when disconnected. WebKit returned an internal navigation error on simulated offline reload and cold launch, even with its shell cached. A separate, minimal local site whose service worker served a cached HTML page reproduced the same offline reload error in that runner. The simulation therefore gives no physical iPhone offline launch result.

### S02 · Physical iPhone result

Owner confirmed on staging that they started a guided workout, used Save & exit, disabled connections and resumed the session with the illustrated animation playing offline. The owner then confirmed the offline relaunch check after fully closing the app. The phone model and iOS version were unreported. Android hardware checks remain pending.

### Physical phone follow-up

1. Open [staging](https://staging.mission15.wiztch.com/latest?review=1&illustrated=1) on iPhone Safari or Android Chrome using a test profile. Start a workout, skip the warm-up and confirm the animation plays during preparation.
2. Pause, choose Save & exit, and start and save a second workout. Return to the first through Progress → In progress and check the exercise, time and any typed reps.
3. Open the app online from your Home Screen once, then turn on airplane mode, close the app and reopen it. Resume a saved workout. Report the phone model, OS version and what happened. Repeat in the browser if Home Screen launch fails.
4. Check one turn through the main tabs with VoiceOver or TalkBack and larger text. Test locking the phone and returning to the same workout. Signed-in sync between two physical devices is tracked separately.

### L01 · Exercise discovery

All 14 JavaScript tests and the focused 320-pixel Chromium library test passed locally. The test checked 27 unique entries, name and workout search, an empty result, timed-side switching, focus on close, and opening a cached exercise offline with an iPhone user agent. Opening previews preserved the existing rep history and saved workout timer. Actual device accessibility remains part of the end-to-end pass.

### A03 · Cloud sync consent

The Firebase Auth, Firestore and Hosting emulator suite passed with the new consent dialog. At 320 pixels the dialog fit, focused “Not now”, and stayed opted out after both “Not now” and Escape. “Not now” left the cloud workout record absent. “Turn on sync” completed the first sync. Subsequent sync, offline recovery and merge, account isolation, and deletion checks also passed. All 14 JavaScript tests passed locally. Physical iPhone presentation and live two-device sync remain part of the end-to-end pass.

### L02 · Exercise favorites

All 14 JavaScript tests and the two focused mobile Chromium library tests passed. The favorites test checked the empty view, saving, search within favorites, focus after closing a detail, and finding and removing a favorite after an offline reload. The Firebase emulator account suite passed with guest and account isolation, cross-device separation, sync, and deletion with saved favorites present. Physical-device accessibility remains part of the end-to-end pass.

### L03 · Custom routines

All 14 JavaScript tests passed locally. At 320 pixels, Chromium passed creation from favorites and the library, reordering, per-step timing validation, a timed-side switch, updating a routine during a pause, offline reload and illustrated resume at the original saved time. The focused test also recovered an unfinished summary offline, saved the recap once, and verified that the program history and timer remained byte-for-byte the same. The Firebase emulator account suite passed with guest and account routine isolation, separate browser profiles, and local routine cleanup on account deletion. Physical-device and accessibility checks remain queued for the end-to-end pass.

### L03 · Duplicate prevention

All 14 JavaScript tests and three focused Chromium routine tests passed locally. Checks covered repeat taps, filtering already-added moves from favorites and the full picker, restoring a move after removal, and validating edits to older routines with repeats. A saved workout with two differently timed entries for the same movement still resumed with both original intervals through the existing checkpoint flow.

### L03 · Saved workout cards

All 14 JavaScript tests and three focused Chromium routine tests passed locally. At 320 pixels the tests checked the illustrated card, readable duration, focus after saving and closing, workout preview, editing and offline recovery. A separate 390-pixel browser check passed for opening a card, starting the workout, saving and exiting, and using Resume from the same card.

### S02 and A03 · Android owner check and first-load performance

The owner reported that online and offline use worked on a physical Android device and that sync worked in both directions with their iPhone. Initial images and clips took almost one minute to appear. The phone model, OS version and measured network speed were unreported. The Android browser offered optional Home Screen installation. The app's manifest supports this and the app has no code invoking the browser prompt.

The updated workout card sprite is 306,918 bytes versus 2,780,010 bytes for the PNG. All 14 JavaScript tests and three focused Chromium checks passed locally. Cold Android-profile Chromium made no MP4 requests for collapsed workout cards, then loaded the correct clip after one card opened. Illustrated offline playback and the iPhone-profile exercise cards also passed. First-load timing on the physical Android device remains open.

The first staging run found that the side-cue test relied on seeking in a clip that the hidden card had already fetched. With deferred loading, the test now checks both cues during ordinary illustrated playback. The revised side-cue test and the Android request test passed together locally.

### A01 · Account startup splash

All 14 JavaScript tests and the Firebase emulator account suite passed locally. At 320 pixels with reduced motion, a deliberately delayed account bundle kept the home screen hidden while the splash fit on screen. Releasing it restored the signed-in profile and cleared the splash. A second launch displayed a different message. Continuing as guest after the eight-second wait showed the guest's saved data and ignored the late sign-in callback. Existing signed-in offline restart, workout recovery and sync tests passed. Physical iPhone presentation remains to be checked.

### A01 · Splash reading time

All 14 JavaScript tests and the Firebase emulator account suite passed. The signed-in startup test measured at least three seconds from the splash paint to showing Home. Account readiness and the display timer run together. The same suite verified rotating messages, slow-start guest continuation and signed-in offline recovery.

### Phase 6 · P01 weekly summary

- `npm test` passed 15 Node tests and built the web and mobile bundles. The new activity test covers manual check-ins, zero timer time, custom recaps, legacy credit, undo and invalid or future dates.
- Chromium verified that a guided recap's recorded time survives reload and appears in Progress. The 320-pixel offline regression covers the year boundary, weeks with and without timer data, multiple workouts on one day, and undo.
- `python scripts/check_builds.py` passed export and import of timer time between the web and bundled builds, plus reload and guided playback. The Firebase emulator suite passed, including verification that the timed program record arrives in a second signed-in browser context.
- Physical iPhone and Android layout and screen reader checks remain queued for end-to-end testing.

### Phase 6 · P04 Progress redesign

`npm test` passed 15 Node tests and rebuilt both bundles. Focused Chromium checks verified the collapsed records and backup tools, program and custom workout recovery, calendar navigation, and the Profile shortcut. The 320-pixel measurement regression verified cancel, explicit save, rejected values, storage failure with a retry, reopening offline, and clearing one field while preserving the others. The browser build check passed the JSON transfer and guided playback through both bundles.

Physical iPhone and Android checks remain queued for the end-to-end pass. Include measurement entry with the keyboard open, large text, VoiceOver and TalkBack.

The side-log regression opens **Workout history → Exercise records** to verify that paired results are still visible there and that the Progress overview stays clear.

### Phase 6 · P02 activity and exercise trends

Focused Chromium checks verified the empty state, the collapsed overview, four Monday-start calendar weeks around a year boundary, an offline reload at 320 pixels, partially timed weeks, and separate workout and active-day totals. The exercise regression verified that missing rounds leave a gap in the chart and that the session's recorded results remain readable. Physical-device and screen reader checks remain queued.

Local release verification passed 15 Node tests, 55 Chromium tests, and the bundled browser smoke check for backup transfer and guided playback.

### Phase 6 · P03 optional coaching

The Chromium regression checks default-off consent, incomplete history, preferred rest days, recent hard effort, a weekly goal reached using program and custom workouts, and turning coaching off after an offline reload at 320 pixels. Physical-device and screen reader checks remain queued.

The Firebase Auth, Firestore and Hosting emulator suite passed guest and signed-in profile isolation and deletion of the signed-in coaching preference. WebKit iPhone emulation passed the switch and Home card layout at 320 pixels. The bundled browser smoke check passed backup transfer, reload and guided playback.

### Phase 7 · Initial physical-device staging pass

The owner reported that all three scenarios passed on physical iPhone and Android devices using the staging web app. Phone models, OS versions and the exact build were unreported.

| Scenario | Owner-reported result |
|---|---|
| Offline iPhone recovery | Saved and exited a program workout, reopened in airplane mode and resumed at the saved exercise with the illustrated demo playing. |
| Two-way sync and completion | Synced the paused workout from iPhone to Android, resumed and completed it there, and confirmed the completion in Weekly summary on iPhone after syncing back. |
| Screen reader control labels | VoiceOver on iPhone and TalkBack on Android announced Resume workout, Skip step and the Coaching switch. |

Large text, measurement entry with the keyboard open, full accessible onboarding, installed Home Screen launch checks and signed native beta checks remain open.

### Phase 7 · R02 native controls

`npm test` passed 15 Node tests and built the web and mobile bundles. `npm run native` synchronized the four plugins to both platform projects. `python scripts/check_builds.py` passed backup transfer, reload and guided playback, plus simulated Capacitor checks for default-off controls, notification denial and opt-in, weekday replacement and cancellation, preservation of unrelated notifications, haptic cues, screen wake release on background and finish, and keyboard onboarding at 320 pixels.

Physical checks are separate. On a native build, schedule a reminder for a near-term time and verify delivery while the app is closed, replacement and cancellation. Verify haptics at an interval and side change. Verify screen wake during a running timer and release after pause, background, and completion. Run onboarding with VoiceOver on iPhone and TalkBack on Android, including enlarged text, week/day selection and returning from Settings. Test Android timing under battery management.

### R02 · Android installed build

The native workflow publishes a debug-signed staging APK with a SHA-256 checksum. The job checks the signature, application ID, minimum Android SDK and bundled native-control script before upload. Use this APK for the physical Android checks above. The prior staging browser pass is recorded separately.
