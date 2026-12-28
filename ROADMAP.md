# MISSION 15 delivery plan

The live GitHub Pages release includes 56 sessions, 27 illustrated and realistic exercise previews, guided and manual timers, optional voice, side tracking and local history. Professional assessment of movement quality and physical device testing are open. The following sequence keeps the existing site usable throughout migration.

| Milestone | User outcome | Exit criteria |
|---|---|---|
| 1.x stabilization | Finish safely on a real phone | Test Safari, installed PWA and Android Chrome. Address timer and media failures. Review all technique cues and movements before promoting previews. |
| 2.0 foundation | Keep progress when changing devices or domains | One tested history contract, additive backup transfer, reproducible web and mobile assets. Establish a permanent nonproduction URL before changing the public host. |
| 2.0 shared client | Same workout experience on three platforms | Extract the timer and program, introduce React one screen at a time and run packaged builds on iOS and Android. |
| 2.1 accounts | Sign in optionally and recover history | Guest workouts remain available offline. Account isolation, migration consent, deletion, recovery and conflict tests pass. |
| 2.2 experience | Choose a program and build a routine | Onboarding, dashboard, profile, accessible completion summary, achievements, streaks, calendar, notifications and opt-out controls. |
| 2.3 training | Adjust difficulty safely | Reviewed alternatives and progression preserve the original 15-minute plan. |
| 3.0 store release | Install a signed app | TestFlight and Play closed testing, privacy disclosures, crash recovery, accessibility and review approval. |
| Later | Evaluate subscriptions and health integrations | Validate demand, privacy obligations and cost before committing. |

## Delivery status

[Staging](https://mission15-staging.web.app/latest?review=1&illustrated=1) · [Staging commits](https://github.com/orenco83/mission-15/commits/staging/) · [Test evidence](TEST_PLAN.md) · [Deployment and rollback](CLOUD.md)

| IDs | Delivered and verified | Still open |
|---|---|---|
| F01, F02 | Shared history validation, additive import and web/mobile builds passed local transfer and regression checks. | Native device builds belong to C03. |
| S01 | Firebase Hosting serves a separate staging build with a commit identifier. Build b6c028d passed live offline recovery in Chromium. Deployment verification retries stale HTML before failing. | Rollback and restoration passed on an expiring preview channel. |
| S02, S03 | Owner confirmed the shoulder tap fallback issue resolved on iPhone with 234ba04. After an iPhone play icon appeared during Bird dogs, iOS guided illustrations now preload frames and follow the workout timer directly. Owner confirmed guided autoplay works on iPhone with 48dce68. Illustrated workouts use flat skin colors and matching clothing on both sides. Owner confirmed the corrected colors on iPhone with 253d020. Previews remain opt-in. Guided workouts and expanded cards remember the illustrated review choice. Staging iOS cards use the same instructor frames as guided playback. Failed card previews use matching illustrated frames. | Verify Bodyweight squats in the Workout list on a physical iPhone. Check Low Power Mode, Reduce Motion and installed mode. Obtain professional movement review. |
| S04, C01–C04 | C01 provides a shared TypeScript scheduler. C02 moves Progress to React. C03 [Android debug and unsigned iOS simulator builds](https://github.com/orenco83/mission-15/actions/runs/51242033335) passed for 739346b. C04 mirrors legacy storage into versioned IndexedDB. A Chromium restart restored the guided timer paused in the emulator test. | Verify physical offline launch, guided playback and forced termination. Legacy storage remains authoritative. Test migrations on real devices before considering a primary store switch. |
| A01–A03 | [PR #9](https://github.com/orenco83/mission-15/pull/9) added staging accounts, owner-only access and optional history sync ahead of C04. Owner confirmed cross-device sync on staging 7cc0469. Emulator checks cover isolation, conflicts, password replacement and two-way merge after a full offline Chromium restart, timer isolation and idempotent repeat sync. | Verify offline cold restart, recovery and reauthentication on physical devices. Complete migration and privacy decisions before rollout. |
| A04, A05 | Emulator checks confirm removal of the login, local account keys and cloud history. Owner confirmed Google web sign-in after the callback fix in [PR #10](https://github.com/orenco83/mission-15/pull/10). | Validate deletion, export, retention and domain transfer on staging. Apple sign-in, linking and native redirects remain pending. |
| E01 | Optional setup with goal, experience and weekly target. Skip and reopen from the avatar. | Verify setup with VoiceOver and TalkBack. |
| E02 | Time-based greeting, current workout and progress from the selected week. Start remains one tap. | Check live device layouts and large text. |
| E03 | Four original avatars, editable greeting and goals, selected-week measurement editing via Progress and access to settings. | Check on physical phones. Preferences are local to this device, account and origin. |
| E04 | Guided and manual timer recaps, explicit completion, and six milestones derived from unique completed missions. Paused recovery preserves skips for new timers. | Check VoiceOver, TalkBack and installed mode on physical devices. Older checkpoints lack skip details. |
| E05 | Progress calendar with monthly activity, date details, current and best streaks and milestones. Repeats on a new local date preserve existing mission credit. | Verify local midnight, timezone changes and accessibility on real phones. Undated history stays outside the calendar. |
| R01–R03 | Production remains on GitHub Pages. | Production migration, reminders and store testing remain pending. |

**Next checks** — Confirm S02 behavior on physical iPhone and Android devices. For the remaining device sync check, edit a synthetic session offline, restart, reconnect and check for missing or duplicate entries. Confirm signing out restores the separate guest history. Record build, device, OS and outcome in TEST_PLAN.md.

## v2.2 · Premium fitness experience

E01–E05 are implemented for staging and the shared client. Next verify the five flows on physical devices and complete the open P0 and P1 checks. The owner requested experience work alongside ongoing device and migration checks. Production is unchanged. Follow this order within the milestone. Existing P0 and P1 priorities remain in place.

| ID | Priority | Feature and acceptance criteria | Depends on |
|---|---|---|---|
| E01 | P2 | **Personalized onboarding** — Choose fitness goals, experience level and preferences. Allow guests to skip setup and revisit it later. Verify choices persist separately for each user. | C04, A01 |
| E02 | P2 | **Redesigned home dashboard** — Show a personalized greeting, today’s workout and weekly progress. Verify starting a workout takes one tap and progress matches history, including an empty week. | E01, F01 |
| E03 | P2 | **User profile** — Edit an avatar, measurements and goals, and access account settings. Verify edits survive reopening and stay private when switching accounts. Preserve existing measurements. | E01, A01 |
| E04 | P2 | **Workout completion experience** — Show an accessible session summary, earned achievements and encouragement. Distinguish skipped steps from completed work and prevent duplicate awards on reload. | C01, F01 |
| E05 | P2 | **Streaks and calendar** — Show consistency, streaks and milestones on a calendar. Test missed days, multiple sessions on one day and local midnight. Preserve undated history without inventing completion dates. | E04, F01 |

## Prioritized backlog

Work from the top within each priority. IDs stay stable across releases. Each entry names a testable completion condition.

| ID | Priority | Work and acceptance | Depends on |
|---|---|---|---|
| F01 | P0 | Shared history validator and storage adapter, additive import and separate-origin transfer test. Existing JSON round-trips. | None |
| F02 | P0 | Web and bundled assets from one source. Verify offline assumptions and exclude development files. | None |
| S01 | P0 | Deploy a separate Firebase Hosting staging site. A tester can open it without a ChatGPT account. Show build SHA and verify rollback. | F02, owner project selection |
| S05 | P1 | Connect staging.mission15.wiztch.com to staging only. Verify DNS, HTTPS, login and history transfer. | S01, DNS access |
| S02 | P0 | Test staging on iPhone Safari, installed mode and Android. Lock, interrupt, rotate, resume, disconnect and upgrade during a session. Record device and OS. | S01 |
| S03 | P0 | Review both sides, timing, joint motion and instructions for every exercise. Keep pending media opt-in. | Qualified reviewer |
| S04 | P0 | Persist a paused workout checkpoint and offer resume or discard after process termination. Never count an interruption as completed work. | F01, timer extraction |
| C01 | P1 | Extract a deterministic TypeScript scheduler. All 56 schedules total 900 seconds, including prep and side switches. | F01 |
| C02 | P1 | Move the progress screen to React first. Preserve field labels, data and navigation. Remove inline handlers incrementally. | F01 |
| C03 | P1 | Add Capacitor shells using dist/mobile. Signed-out, offline first launch and guided playback work on both devices. | F02, confirmed app IDs |
| C04 | P1 | Implement async local storage with versioned IndexedDB migration and verified rollback. Keep exported backups readable. | F01 |
| A01 | P1 | Implement guest plus optional email sign-in in emulators. Verify email, reset password, sign out, reauthenticate and delete. | C04, privacy decisions |
| A02 | P1 | Enforce owner-only rules. Reject unauthenticated, cross-user and invalid writes in emulator tests. | A01 |
| A03 | P1 | Sync opted-in history with durable offline retry, conflict review, session isolation and idempotent guest import. | A02 |
| A04 | P1 | Validate account deletion, data export, retention and domain migration on staging. | A03, S01 |
| A05 | P2 | Add Apple and Google sign-in with tested account linking and native redirects. | A01, C03 |
| R01 | P2 | Promote a tested build to the production domain, keep the old site available for exports and rehearse rollback. | S02, A04 |
| R02 | P2 | Deliver opt-in, device-local reminders for selected weekdays and time. Add optional haptics for interval and side changes and screen wake while the timer runs. Verify accessible onboarding on both native platforms. | C03, E01 |
| R03 | P2 | Run TestFlight and Play beta. Validate store policies, data disclosures, offline upgrades and account deletion. | R02, S03, A04 |

P0 protects existing users and validates the platform. P1 builds shared capabilities. P2 covers rollout and product expansion. P0 device and professional review can proceed alongside client engineering.

S05 staging domain support requested alongside Phase 2. The app accepts the exact staging host and the original web.app address. The CNAME and Firebase Auth allowlist are configured. The owner reports the iPhone certificate warning cleared. [Independent public TLS verification passed on 29acd5f](https://github.com/orenco83/mission-15/actions/runs/51248090810). Confirm real account login and history sync on the new hostname.

## Phase 4 · Personalized training (v2.3)
Owner requested product personalization alongside the remaining device, review and account checks. Existing P0/P1 release gates remain open.

| ID | Priority | Scope and acceptance | Dependencies |
|---|---|---|---|
| T01 | P2 | Offer a weekly shortlist from goal, experience and target. Explain suggestions, exclude completed missions, allow every original selection and preserve a skipped setup. | E01, E02, E05 |
| T02 | P2 | Respond to recent effort and offer explicit lighter timing within the original program range. Preserve 900 seconds, sides, prep, original logging slots and interrupted session timing. Never increase intensity automatically. | T01, C01, S04 |
| T03 | P2 | Offer reviewed exercise alternatives with explicit choice, matching animations and separate result attribution. Pending qualified review. | S03, T02 |
| T04 | P2 | Map preferred training days to calendar dates, handle missed days and keep history intact. Pending. | T01, E05 |

### Phase 4 delivery status
- T01 implemented for staging. Open For you or Next time on Workout after saving a profile. Suggestions use the existing program. No new training content or remote AI service.
- T02 implemented for staging. An optional lighter preview uses 30s work and 30s rest in weeks 3–8. High effort prioritizes recovery. Timing cannot increase automatically. Confirm comfort, recovery and side cues on phones and review with a professional.
- T04 implemented for staging. Preferred days generate rolling suggestions. Only confirmed workouts enter the calendar. Preferences remain local. Notifications are separate under R02.
- T03 remains pending qualified exercise review. T04 was independent of T03 and proceeded while review remains open.
- S02 follow-up. Owner confirmed that the exercise card fallback was fixed on staging after PR #32. Installed mode, Low Power Mode and accessibility checks remain open.

### Later product proposals
These ideas are pending prioritization before implementation. Phase 5 covers a searchable exercise library, favorites and custom routines. Phase 6 covers deeper analytics, coaching and engagement. Phase 7 continues native distribution and release checks under R01–R03. Phase 8 evaluates health integrations and subscriptions. Profile sync, additional recovery programs and dark mode remain proposals.

## Phase 4.5 · Navigation and usability
| ID | Priority | Scope and acceptance | Dependencies |
|---|---|---|---|
| UX01 | P1 | Review five interactive mobile mockups at a separate staging address. Start from Home in one tap, browse Explore, pause and skip in Workout, inspect Progress and edit a sample Profile. Keep real storage and accounts isolated. | E01–E05, T01 |
| UX02 | P1 | After design review, integrate the approved navigation with real accounts, recommendations, scheduling, timers, manual logging, backups and offline recovery. Verify compatibility and mobile accessibility. | UX01 |
| UX03 | P1 | Preserve independent paused workouts by profile, week and routine. Migrate the original timer, autosave time and skips, retain rep logs, offer save/continue/confirmed discard, prioritize latest on Home and list all in Progress. Allow five seconds to prepare and optional warm-up after 30 minutes. Sync saved positions with optional account sync and avoid duplicate credit. | UX02, T01 |

**UX01 approved.** The isolated prototype remains at /preview/ with sample data.

**UX02 and UX03 implemented for staging.** [Open the integrated app](https://staging.mission15.wiztch.com/latest?review=1&illustrated=1). Home prioritizes the latest saved workout. Explore includes filters, routine details and program selection. Progress lists unfinished sessions above the calendar. Profile connects to training preferences, settings, measurements and staging accounts. The existing player handles timing, media, side logs and completion. A saved position belongs to one profile, week and routine. Verified accounts with sync enabled can resume on a second device after syncing.

**Physical staging pass.** The owner verified offline iPhone workout recovery, iPhone-to-Android workout handoff, completion sync back to the iPhone, and selected VoiceOver and TalkBack labels. See the Phase 7 evidence in TEST_PLAN.md. Large text, full accessible onboarding, and signed native builds remain open.

**UX02 Home week bar fix.** The seven weekday buttons show dates for the current local calendar week. Today, the selected routine and completed program sessions have separate indicators. Changing the program week keeps the dates tied to the current calendar week.

**S01 rollback rehearsal.** The staging workflow can re-release the previous version and then restore the candidate on an expiring Firebase Hosting preview channel. Verification covers the build, offline animation and retained guest workout data. See the rehearsal results in TEST_PLAN.md and the staging workflow.

**S01 verified.** Firebase served dd45924, rolled back to 913a6df and restored dd45924 on a temporary preview channel. All three Chromium checks recovered the saved guest workout, logged reps and offline animation. [Rehearsal results](https://github.com/orenco83/mission-15/actions/runs/513737358108)

**S02 browser checks.** On staging dd45924, Android-sized Chromium passed offline restart and exact workout recovery. iPhone-sized WebKit passed exact recovery after an online restart and continued illustrated playback when disconnected. The owner confirmed that a guided workout saved with Save & exit resumed with the animation playing offline on a physical iPhone. The owner also confirmed reopening the iPhone app while offline after fully closing it. Testing on physical Android hardware remains open.


## Phase 5 · Exercise discovery and routines

| ID | Priority | Scope and acceptance | Dependencies |
|---|---|---|---|
| L01 | P2 | Browse all unique program exercises under Explore → Exercises. Search by exercise name or workout, show an empty state, and open existing illustrations and cues without starting a workout. Keep search available offline and preserve media preferences. | UX02, S02 media |
| L02 | P2 | Save and remove favorite exercises and find them through a searchable Favorites filter. Keep favorites available offline and separate for each guest or signed-in profile. Store them on the device and exclude them from cloud sync. | L01 |
| L03 | P2 | Create and edit ordered routines from the exercise library and favorites. Set work and rest durations and use the guided player with independent offline recovery. Record interval results in separate local history. Leave the 8-week program, its cloud sync and JSON backup format intact. | L01, UX03 |

The end-to-end pass will cover physical Android recovery, physical accessibility and interruption checks, and live saved-workout sync between two devices. The iPhone offline reopen and playback check has passed.

**L01 implemented for staging.** Open Explore → Exercises to browse 27 movements, search by name or workout and review the existing demonstration and cue. The library uses the same preview preferences and cached illustrations as workout cards. Custom routines remain pending under L03.

**A03 sync consent.** Use plain-language consent with “Turn on sync” and “Not now”. Explain what sync saves, where it is stored, and how to pause it. Check that dismissal leaves sync off and that continuing enables the existing sync flow.


**L02 implemented for staging.** In Explore → Exercises, open a movement and tap Save to favorites. The Favorites filter works with search and offline. Favorites stay on the device and are stored separately for each profile. Account deletion clears that account's local favorites.

**L03 implemented for staging.** Create and edit workouts in Explore, choose from the full library or favorites, reorder movements and set work and rest times. The guided player uses the same illustrations, side timing and controls. Custom workouts resume from Progress and save timer recaps in their own history. Editing a routine leaves paused workouts intact. Custom data stays local to each profile and outside program credit, streaks, cloud sync and legacy JSON backups. Physical-device checks remain queued for end-to-end testing.

**L03 duplicate prevention.** Each exercise can be added once per routine. The picker excludes exercises already added and requires a fresh selection after each addition. Existing saved routines and paused workouts with repeated exercises remain playable. Remove repeats before saving edits to an older routine.

**L03 saved workout cards.** Give custom routines the same illustrated cards and detail sheet as program workouts. Show duration, exercise count and paused status, with Start or Resume and Edit available from the details.


**S02 Android follow-up.** The owner reported online and offline workouts working on a physical Android device and two-way sync with their iPhone. Initial image and video loading took nearly a minute in that test. Reduce the decorative artwork download and defer collapsed exercise videos until opened, while retaining the offline shell. Recheck first-load timing on Android. The browser's optional Home Screen installation belongs to the web app.

**A01 account startup.** Show a branded splash with a different short message per launch while the app identifies the active profile. Keep the motivational message visible for at least three seconds while the account loads. Reveal the correct workouts when both the minimum display time and account startup are complete. Offer Retry and Continue as guest if startup stalls, and keep the guest session isolated if sign-in finishes later. Android owner confirmed the first-load artwork and clip improvement on staging.

## Phase 6 · Progress insights

| ID | Priority | Scope and acceptance | Dependencies |
|---|---|---|---|
| P01 | P2 | Show weekly workouts logged, distinct active days and recorded timer time in Progress. Include dated program check-ins and saved local custom workouts. Keep older undated credit in program totals. Save timer seconds with new program recap check-ins without estimating time for manual entries. Verify week boundaries, undo, backup compatibility and offline use. | E04, E05, L03 |
| P02 | P2 | Compare activity across weeks and chart exercise performance where enough comparable results exist. Clearly label missing data and show an empty state. | P01, C02 |
| P03 | P3 | Offer one optional coaching message on Home, with consent in Profile. Use dated program and custom workout logs, preferred training days and recent effort. Verify missing history, rest and weekly goals, and ensure the choice stays local to each profile. | P02, T01, T02, T04 |
| P04 | P2 | Simplify Progress before adding deeper trends. Surface the weekly summary and resumable workouts first. Place calendar, program milestones, exercise records and backup tools behind clear controls. Offer optional measurement logging for one program week at a time with explicit Save and Cancel. Preserve existing records, units, offline access and the Profile entry point. | P01, E03, E05, UX03 |

**P01 implemented for staging.** Find the Monday–Sunday summary in Progress. It counts dated workouts and includes recorded time from saved custom recaps and new timer-backed program check-ins. Verify the summary on a physical iPhone and Android during the end-to-end pass. Public release naming and distribution remain separate decisions.

P04 moves ahead of P02 so the existing information is easier to find before new trend views are added.

**P04 implemented for staging.** Progress opens with the weekly summary and any paused workouts. Workout history contains the calendar, milestones and recorded exercise results. Log measurements opens one program week at a time, with explicit Save and Cancel. Physical-device and screen reader checks remain queued.

**P02 implemented for staging.** Open Progress → Workout history → Activity trends to compare workouts, active days and recorded timer time over four calendar weeks. The current row is labeled as a partial week. Exercise records show comparable program-week results for Monday push-ups, Monday forearm plank and Wednesday bodyweight squats. Physical-device and screen reader checks remain queued.

**P03 implemented for staging.** Profile → My training → Coaching opts a profile into one daily Home suggestion based on recorded activity, preferred days and recent effort. Coaching works offline. It can acknowledge a weekly target or suggest a rest day. It stays off until enabled and can be turned off on the same screen. Physical-device and screen reader checks remain queued.

Phase 6 feature work is complete on staging. The initial Phase 7 physical-device staging pass is complete. The next Phase 7 work is native readiness under R02, including local reminders, haptics, screen wake controls and accessible onboarding. R03 beta testing, R01 production rollout and qualified exercise review remain open.

**R02 native controls implemented for staging builds.** Settings includes weekly local reminders, optional interval and side haptics, and screen wake during a running workout. Physical notification delivery, vibration, screen wake, and native VoiceOver and TalkBack onboarding verification remain open before beta.
