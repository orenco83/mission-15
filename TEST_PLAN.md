# Test plan
Status: planned; no formal test suite or device verification established.
## Automated
Verify 56 sessions, unique exercise inventory, every schedule totals 900s, correct work/rest by week, recovery durations, timer pause/resume/reset and completion with fake clock. Verify guided transitions, quick logging across intervals, final result entry, five-second warning once per interval, voice off, navigation while timer active. Test valid/invalid results, personal records, charts, metrics, completion counts, storage reload and backup roundtrip including legacy data, malformed backup rejection.
## Browser and device
Run desktop Chromium and mobile viewport tests; real iPhone Safari and installed PWA manual tests. Check touch targets, safe areas, scrolling, reduced motion, keyboard input, speech permissions, background/lock limitations, offline cold start after cache priming, service worker upgrade without losing data, icon and manifest. Test missing media fallback and playback offline.
## Media
Verify every exercise matches plan, loops correctly, has accessible description and provenance, no logos or third-party footage. Obtain qualified technique review before commercial release.
## Release gate
Record test commands/results, device/browser versions, failures and known limitations. Verify GitHub Pages deployment URL and version. Do not report unexecuted tests as passed. Preserve user data; use synthetic fixtures only.