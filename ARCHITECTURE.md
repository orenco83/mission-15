# Architecture
Static vanilla HTML/CSS/JS PWA hosted on GitHub Pages, no backend. app.js defines plan, state, timer, storage, rendering, speech and charts. guided.js supplies explicit render hooks for guided overlay, schematic poses and records. manifest.json and icon.svg provide install metadata. sw.js caches same-origin assets. Inspect current source before refactoring.
## Data contract
localStorage mission15-v1: object keyed by week-day (week 1–8, day 0–6 Monday–Sunday). Each record has results keyed exerciseIndex-roundIndex, done boolean, optional effort; Monday records may hold metrics {weight,fat,waist}. Values in results are strings; numeric analysis must reject invalid entries. Voice preference separate mission15-voice. Existing JSON export is raw record map. Preserve old backups and migrate explicitly if needed. No personal data in repo.
## Timer
Wall-clock deadline with interval polling; foreground/background behavior must be tested. paint calls guidePaint; quick inputs write to existing record. Review lifecycle, pause/resume, final exercise logging, and recovery durations.
## Risks
Global functions and inline handlers are fragile; refactor incrementally with tests. The Apple touch PNG is derived from icon.svg. Test installation on iPhone. Speech and timer background behavior are platform dependent. No cloud synchronization currently.
## v1.2 implementation
Load library.js, media.js, app.js and guided.js in that order before the first render. Schedule tuples contain label, duration in seconds, optional result key and exercise name. Non-work phases reuse the most recent result key in guided mode. A paused session retains milliseconds in memory. Changing tabs pauses it. Changing sessions discards the timer. Elapsed time includes background time while the page survives.

## v1.3 review build
library.js is a static catalog shared by the page and service worker. media.js validates the exact plan name, local path, provenance and duration. Zero seconds denotes a PNG still. Positive durations denote MP4 loops. Normal sessions require an approved review and a nonempty reviewer ID. Only explicit review mode also displays pending studies. The review URL is a display setting, not an access control. Files on a public host are accessible directly.

Both views use exerciseMedia. Guided mode requests muted inline playback unless reduced motion is preferred. Cards and the gallery require a gesture. Starting guided mode pauses any card video. Pausing the timer pauses guided playback. Videos resume with the timer unless paused manually. Missing or failed assets fall back to a labelled schematic.

The shell and opt-in downloads have independent cache names. Increment both when replacing media. The worker serves single byte ranges from full offline files. Downloads check content type, response status and a 16 MiB total budget. Interrupted downloads may leave a partial collection. Retry to complete it or remove the saved files. The browser may also evict them. Only the shell installs automatically.

Side guidance uses the shared movement maps in library.js. The active half comes from the work deadline in milliseconds. The original step index and round slot remain stable through the switch. New per-session optional sides maps use existing exercise-round slot keys and Right/Left numeric entries. Existing results, including earlier combined entries, are preserved. Activity totals and session completion remain independent of side logging.
