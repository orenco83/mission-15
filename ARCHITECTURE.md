# Architecture
Static vanilla HTML/CSS/JS PWA hosted on GitHub Pages, no backend. app.js defines plan, state, timer, storage, rendering, speech and charts. guided.js supplies explicit render hooks for guided overlay, schematic poses and records. manifest.json and icon.svg provide install metadata. sw.js caches same-origin assets. Inspect current source before refactoring.
## Data contract
localStorage mission15-v1: object keyed by week-day (week 1–8, day 0–6 Monday–Sunday). Each record has results keyed exerciseIndex-roundIndex, done boolean, optional effort; Monday records may hold metrics {weight,fat,waist}. Values in results are strings; numeric analysis must reject invalid entries. Voice preference separate mission15-voice. Existing JSON export is raw record map. Preserve old backups and migrate explicitly if needed. No personal data in repo.
## Timer
Wall-clock deadline with interval polling; foreground/background behavior must be tested. paint calls guidePaint; quick inputs write to existing record. Review lifecycle, pause/resume, final exercise logging, and recovery durations.
## Proposed media
assets/exercises/<slug>.webp or .mp4 plus static fallback, metadata manifest with exercise name, source, review status, duration and file path. Same-origin offline cache; lazy load and avoid unbounded cache growth. Actual format subject to Safari testing. No external tracking.
## Risks
Global functions and inline handlers are fragile; refactor incrementally with tests. The Apple touch PNG is derived from icon.svg. Test installation on iPhone. Speech and timer background behavior are platform dependent. No cloud synchronization currently.
## v1.2 implementation
Load media.js, app.js and guided.js in that order before the first render. Schedule tuples contain label, duration in seconds, optional result key and exercise name. Non-work phases reuse the most recent result key in guided mode. A paused session retains milliseconds in memory. Changing tabs pauses it. Changing sessions discards the timer. Elapsed time includes background time while the page survives.

## v1.3 integration boundary
Populate the local library in media.js by exact plan name. The initial library is empty. Each entry requires name, generator, date, reference (generation ID or prompt), source (original filename), terms, review, reviewer (non-personal review ID), description, seconds and file. Only approved entries at assets/exercises/<lowercase-name-with-spaces-replaced-by-hyphens>.mp4 qualify. Approval must follow ASSET_POLICY.md and is a human decision. Field checks alone cannot verify provenance or technique.

Playback requires user action. Keep native controls, inline playback and a muted loop. Leave the labelled schematic available until a frame loads and restore it on error. The v1.2 worker caches the shell only. Before enabling clips, implement an explicit size budget, versioned opt-in media downloads, eviction and Safari byte-range handling. Verify seeking, offline playback and low-storage fallback with approved files.
