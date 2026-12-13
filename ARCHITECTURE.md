# Architecture
Static vanilla HTML/CSS/JS PWA hosted on GitHub Pages, no backend. index.html defines plan, state, timer, storage, rendering, speech and charts. guided.js extends paint/render and adds guided overlay, schematic poses and records. manifest.json and icon.svg provide install metadata. sw.js caches same-origin assets. Inspect current source before refactoring.
## Data contract
localStorage mission15-v1: object keyed by week-day (week 1–8, day 0–6 Monday–Sunday). Each record has results keyed exerciseIndex-roundIndex, done boolean, optional effort; Monday records may hold metrics {weight,fat,waist}. Values in results are strings; numeric analysis must reject invalid entries. Voice preference separate mission15-voice. Existing JSON export is raw record map. Preserve old backups and migrate explicitly if needed. No personal data in repo.
## Timer
Wall-clock deadline with interval polling; foreground/background behavior must be tested. Guided overlay wraps paint; quick inputs write to existing record. Review lifecycle, pause/resume, final exercise logging, and recovery durations.
## Proposed media
assets/exercises/<slug>.webp or .mp4 plus static fallback, metadata manifest with exercise name, source, review status, duration and file path. Same-origin offline cache; lazy load and avoid unbounded cache growth. Actual format subject to Safari testing. No external tracking.
## Risks
Global function wrapping and inline handlers are fragile; refactor incrementally with tests. SVG icon may not work as Apple touch icon; add PNG. Speech and timer background behavior are platform dependent. No cloud synchronization currently.