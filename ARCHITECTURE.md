# Architecture
Static vanilla HTML/CSS/JS PWA hosted on GitHub Pages, no backend. app.js defines plan, state, timer, storage, rendering, speech and charts. guided.js supplies explicit render hooks for guided overlay, schematic poses and records. manifest.json and icon.svg provide install metadata. sw.js caches same-origin assets. Inspect current source before refactoring.
## Data contract
localStorage mission15-v1: object keyed by week-day (week 1–8, day 0–6 Monday–Sunday). Each record has results keyed exerciseIndex-roundIndex, done boolean, optional effort; Monday records may hold metrics {weight,fat,waist}. Results can contain strings or finite numbers; numeric analysis must reject invalid entries. Voice preference separate mission15-voice. Existing JSON export is raw record map. Preserve old backups and migrate explicitly if needed. No personal data in repo.
## Timer
Wall-clock deadline with interval polling; foreground/background behavior must be tested. paint calls guidePaint; quick inputs write to existing record. Review lifecycle, pause/resume, final exercise logging, and recovery durations.
## Risks
Global functions and inline handlers are fragile; refactor incrementally with tests. The Apple touch PNG is derived from icon.svg. Test installation on iPhone. Speech and timer background behavior are platform dependent. No cloud synchronization currently.
## v1.2 implementation
Load library.js, media.js, history-store.js, app.js and guided.js in that order before the first render. Schedule tuples contain label, duration in seconds, optional result key and exercise name. Non-work phases reuse the most recent result key in guided mode. A paused session retains milliseconds in memory. Changing tabs pauses it. Changing sessions discards the timer. Elapsed time includes background time while the page survives.

## v1.3 review build
library.js is a static catalog shared by the page and service worker. media.js validates the exact plan name, local path, provenance and duration. Zero seconds denotes a PNG still. Positive durations denote MP4 loops. Normal sessions require an approved review and a nonempty reviewer ID. Only explicit review mode also displays pending studies. The review URL is a display setting, not an access control. Files on a public host are accessible directly.

Both views use exerciseMedia. Guided mode requests muted inline playback unless reduced motion is preferred. Cards and the gallery require a gesture. Starting guided mode pauses any card video. Pausing the timer pauses guided playback. During lead-in intervals the guide prepares one detached video and moves that same element into the demonstration at prep. Guided videos omit native controls. Blocked autoplay uses the illustrated backup. See S02 below.

The shell and opt-in downloads have independent cache names. Increment both when replacing media. The worker serves single byte ranges from full offline files. Downloads check content type, response status and a 16 MiB total budget. Interrupted downloads may leave a partial collection. Retry to complete it or remove the saved files. The browser may also evict them. Only the shell installs automatically.

Side guidance uses the shared movement maps in library.js. The active half comes from the work deadline in milliseconds. The original step index and round slot remain stable through the switch. New per-session optional sides maps use existing exercise-round slot keys and Right/Left numeric entries. Existing results, including earlier combined entries, are preserved. Activity totals and session completion remain independent of side logging.

## v2.0 foundation decisions

The current UI remains a static PWA. A gradual React and TypeScript migration keeps one workout engine, one history schema and one exercise catalog. Use Capacitor for native packaging and platform APIs. Use Firebase Hosting, Authentication and Firestore when provisioned. The separate staging build adds the accounts beta documented in CLOUD.md. The regular build remains guest-only.

### Implemented boundary

* src/history-store.ts owns the v1 validator, export, additive import preview and injected storage port. history-store.js is compiled and checked in because Pages serves the repository directly. Load it before app.js. The current plan supplies permitted side slots. The store has no UI or network dependency.
* Today the adapter is synchronous. Migrate to asynchronous writes before introducing IndexedDB or remote sync. Keep an immediate in-memory view, serialize durable writes and surface pending or failed writes. A timer tick must never wait for the network.
* npm run build copies an explicit catalog and shell into dist/web and dist/mobile. Web uses the service worker. Mobile loads packaged media, suppresses redundant downloads and skips service worker registration. The mobile output is web content for a future Capacitor webDir, not an APK or IPA.
* Read [the environment and transfer runbook](CLOUD.md) before changing an origin. Import previews add missing week/day records, including empty placeholders created by navigation. Exact duplicates are ignored. Any difference in an occupied session keeps the entire local session, including unknown fields. No information is inferred or combined across conflicts.

### Target structure

React screens dispatch actions to the same TypeScript session engine. Inject a clock, speech, audio, wake lock, notifications, persistence and identity through narrow interfaces. Web implementations use browser APIs. Native implementations use Capacitor plugins where needed. Keep platform credentials in OS-backed secure storage. Ship local content without a remote server URL. Use stable owner-controlled reverse-DNS identifiers and separate staging and release identities. Native signing, permissions, deep links and store review remain separate for iOS and Android.

### Account and sync design (planned)

1. Guest mode creates no network identity. Separate local storage namespaces by guest or authenticated UID. Ask before attaching guest history or measurements. Avoid uploads during initial sign-in. Avoid storing passwords or copying auth tokens to the history store.
2. Store each workout under `users/{uid}/cycles/{cycleId}/sessions/{sessionId}`. Snapshot program version, stable exercise IDs, round, side, units, completion and revision. Keep cycle IDs distinct for repeated eight-week programs. Map the first v1 import to one stable legacy cycle, retaining original slot keys for rollback. Store preferences and optional measurements separately. Do not place private data in Hosting, URLs, analytics or crash reports.
3. Start with deny-all database access. Add rules per collection requiring matching authenticated UID, bounded values, allowed fields and monotonic revisions. Test with two users and no user in the Emulator Suite before provisioning real data. Validate untrusted backups again at the cloud boundary.
4. Queue local changes durably with unique operation IDs and base revisions. Flush on explicit save or interval boundaries, not on every keystroke. Retry with backoff. Check the remote revision transactionally and deduplicate operations. Merge independent session IDs. For competing edits to a session show both versions and require a choice. Tombstones prevent stale offline edits from restoring deleted records.
5. Sign-out must stop listeners and isolate pending writes and caches before another account can open. Offer export for unsynced work. Deletion requires recent authentication, server-controlled removal of nested documents and queued data, and revocation of sessions. Deleting a Firebase Auth record alone leaves Firestore data. Test lost connectivity during deletion and prevent re-upload.

Start with Firestore for structured history only. Bundle the shared exercise files or serve them via Hosting. Avoid paid functions, SMS authentication, continuous listeners across all history and duplicate databases until usage demands them. Reassess billing for trusted tasks such as account deletion before enabling sign-up.

## S04 and UX03 interruption recovery

Each history namespace owns a positions-v2 map keyed by week and day. A validated timer-v1 checkpoint migrates on first read. Save remaining milliseconds, interval, pace, guided mode, skipped milliseconds and last update time. Rebuild the schedule locally, validating saved positions before use. Timers checkpoint each displayed second and on pause. Visibility changes and pagehide pause playback. The optional warm-up and resume countdown run separately from the saved workout. Reset, discard, reaching the end and explicit completion clear that slot. Storage eviction or simultaneous edits in multiple tabs can prevent reliable recovery.

The account adapter stores positionV2 alongside the matching session inside the existing owner-only cycle transaction. splitCycle separates timer and history reconciliation. Compare each position with the previous sync snapshot, propagate deletions and prompt for competing changes. Cloud writes wait for the player to close. A remote position never starts playback. Logged results stay in v1 history and its existing backups. Do not mix client versions during sync.

S02 guided preview recovery converts full HTTP 200 movie responses to 206 for bounded network range requests and cached single-range requests under worker control. Existing partial responses pass through. If guided media fails, the player draws from a local 5 × 8 WebP sheet at the source loop duration. The shell includes all 27 sheets (about 3.5 MiB). Reduced motion keeps the first pose. The timer controls playback and hand cues use the displayed frame. Future loop changes must keep durations in guidedBackup aligned with the originals.

S02 iOS guided illustrations use the same 40-frame sheet as the offline backup, bypassing the native video element and its autoplay policies. The next sheet preloads during rest. Alternating movements reset the loop when work begins. The workout pause, background and reduced-motion rules still apply. Cards and realistic clips retain the video path.

The staging /latest route loads the current shell from the network with an offline fallback. Staging scripts, styles and iOS frame sheet URLs include the build revision to avoid reusing old cached artwork. The route stays on the same origin to preserve account and workout data.

## Phase 2 implementation
src/scheduler.ts owns the program, durations, interval transitions, prep eligibility and side timing. app.js supplies timestamps and presentation callbacks. src/progress.jsx uses React with a local production bundle. It mounts exclusively on Progress and unmounts before other views replace the DOM. The existing history adapter handles all edits and backup actions. The web and bundled clients use identical code and media. Capacitor 8 packages dist/mobile for the iOS and Android staging shells without a server URL. Browser Firebase credentials and staging account code are excluded. The launcher and splash assets derive from icon.svg via scripts/native-assets.sh.

## C04 storage compatibility
The first migration stage retains mission15-v1 and the existing per-account keys as the source of truth. src/history-db.ts serializes asynchronous copies to version 1 of mission15-history, keyed by the same namespace. Each transaction reads the committed local value, validates the original JSON and verifies the copy before commit. Missing keys remove old copies. Account deletion clears the local copy even when the user has switched back to guest mode. No passwords, auth tokens or timer checkpoints are copied. If IndexedDB is unavailable the app retains its existing save and export path and displays a warning.

Rollback to the preceding build reads the untouched legacy keys immediately. MissionDB.rollback(profile) deletes the additional copy only. The next successful migration recreates it. Moving primary reads to IndexedDB is deferred until physical device verification, so older clients can continue writing the same keys.

### E01–E03 dashboard and profile
The Home screen mounts a React dashboard above the existing workout card. It shares the Progress root lifecycle. The session engine retains control of week, day, playback and the timer. Completed days derive from the selected program week's existing done flags. The weekly target sets the progress indicator and limits the Phase 4 shortlist.

The optional local profile uses the current history namespace plus `-profile-v1`. A skipped invitation stores only a flag. A completed profile contains a greeting name, avatar identifier, goal, experience and weekly target. The greeting falls back to the account's first name. These device and origin specific preferences are outside history backups, IndexedDB history mirrors and Firebase sync. Account deletion clears the corresponding local profile on the current device. Sign-out switches namespaces. As with local history, anyone with direct browser storage access can read local preferences.

The profile links to the selected week's existing Progress fields. Measurements retain the same backup format, units and sync consent. Staging exposes the account panel. Guest builds link to workout settings.

### E04 session recap and milestones
Each timer build starts a fresh array of milliseconds removed per step. A skip deducts the unused portion, retaining any five-second preparation still to run. A second skip on the same lead-in adds only the remaining time. Natural expiry and pauses deduct nothing. The optional array travels with the local paused checkpoint. Old checkpoints can resume without it and show a limited recap.

Both views use MissionScheduler.summarize. The timer value covers all timed steps including breaks. An exercise interval is finished if its timer ran out without a skip. Counts do not measure movement or infer reps. Recaps are transient. Explicit completion uses the existing done flag and writes no new history fields. Progress derives milestones from unique completed program slots. Replays, backup imports and reloads cannot append duplicate awards. Undoing a completion recalculates the milestones. E05 will need dated records for calendar days.

### E05 dated history
Optional workoutDates stores unique, validated YYYY-MM-DD labels on each program record. The local date of explicit confirmation is retained across travel. Calendar arithmetic uses UTC ordinals of those labels to avoid DST gaps. Multiple program slots on one date contribute one streak day. The calendar counts the current run ending today or yesterday and the longest run through today. The open calendar refreshes at local midnight, focus and visibility changes.

The done flag remains authoritative for the program and existing achievements. Repeating a previously undated mission sets undatedMission so undoing a repeat preserves the earlier credit. An empty dates array after undo keeps the change visible to the existing conflict resolver. The same backup, local namespaces, IndexedDB mirror and optional Firestore history carry the fields. Concurrent edits to the same mission still need conflict review. The calendar stores neither timestamps nor distinct attempts for the same slot on one date.

### S02/S03 Workout card previews
The card and guided player share the original 40-frame instructor sheets. Opening an illustrated iOS card decodes its sheet on demand. A failed preview video or still also selects the corresponding sheet, including when a failure occurred before expansion. No replacement exercise is used. A card has its own play and pause state. Collapsing it, playing another demonstration or starting a guided workout stops its loop. Reduce Motion starts the card on the first frame with an explicit play control. Guided playback remains timer-driven.

Opening a card from the illustrated review link persists that choice on the device. On a plain launch with previews already enabled and no saved style, use illustrations. Explicit style choices and preview opt-out remain available.

### Phase 4 personalized training
MissionScheduler.recommend ranks the existing seven program slots per goal and experience. It removes completed slots and limits the list to the remaining target. High effort means a slot completed today or yesterday with a stored rating of 8 through 10. Effort belongs to the program slot, so it can reflect a previous attempt. Undated history counts toward the target without triggering a recent-effort rule. Beginning users, returning users after week four and users with high effort get lighter previews when possible. Recovery keeps its normal timing. Suggestions run locally without an AI service.

Optional preferred weekday indices extend the device profile. Missing preferences default to flexible. trainingDates assigns rolling civil dates without saving future completions. Choosing Preview keeps the original program slot. Pace is locked during an active or paused timer. The optional lighter flag on the local checkpoint restores its exact schedule. Old checkpoints default to original timing. Switching accounts clears preview state. No new cloud or backup fields.

### P01 weekly summary

Program recap check-ins can attach integer timer seconds to a local workout date in the existing session record. This optional field travels with the existing backup and account sync payload. Undo removes that date's duration. Legacy records still load and a timer entry only contributes while its completion date is present. The weekly view combines dated program check-ins with local custom recaps at presentation time, leaving streaks, mission credit and custom storage independent. The week runs Monday through Sunday in the device's local calendar.

### P03 coaching

The Home message derives from the same local calendar week, dated activity, and recent-effort rules as Progress and training suggestions. The opt-in flag uses the active history namespace with a `-coaching-v1` suffix. It stays outside history backups and cloud sync, and account deletion clears it. The coach reads program and local custom recaps. It never writes workout data or controls the workout timer.

### R02 native workout controls

The mobile build injects the native Settings controls and bundles a Capacitor adapter. The shared timer reports running state and interval or side changes to the adapter. App backgrounding pauses and checkpoints the workout. The adapter releases screen wake when the timer pauses, finishes, or the app moves to the background. Wake and haptics use device-local preferences. The notification panel reads the app's reserved IDs from the platform scheduler, replaces or removes only those reminders, and requests display permission on save. Android reminders use inexact alarms. The browser and backup builds keep the existing history format.
