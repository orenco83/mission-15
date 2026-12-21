# mission-15
## Mobile redesign
Choose a week and day in Workout, then start a guided session or expand an exercise to review its cue and log results. Settings contains voice, AI preview and offline video options. The new layout uses style.css and locally cached routine illustrations. Workout data and JSON backups still use the existing format.

## v1.3 development preview
Open [the gallery](review.html) and read [REVIEW.md](REVIEW.md) for offline setup and technique review. The production baseline is v1.2.1.


## Codex handoff
MISSION 15 is a mobile-first eight-week beginner calisthenics PWA. Version 1.2. See AUDIT.md for deployment checks and device limitations. Serve locally with `python3 -m http.server 8000` and open http://localhost:8000. Entry point index.html loads media.js and app.js for media selection and workout logic. The file guided.js adds guided training; manifest.json, icon.svg and sw.js support installation/offline use. Read AGENTS.md, PRODUCT_REQUIREMENTS.md, ARCHITECTURE.md, ROADMAP.md, ASSET_POLICY.md and TEST_PLAN.md before changes. First stabilize and test existing functionality. The preview library awaits professional review. Intended live URL: https://orenco83.github.io/mission-15/.

## Regression tests
See [TEST_PLAN.md](TEST_PLAN.md) for local Chromium setup and [AUDIT.md](AUDIT.md) for findings. Bump the worker cache when changing any shell asset.

## Illustrated studies
Open [the prototype gallery](illustrated/index.html) on a local server. Use its Workout link to try the push-up and squat studies during prep and exercise. The URL requires both `review=1` and `illustrated=1` for this opt-in path on a fresh installation. Returning to the standard URL restores normal media selection. The optional illustrations stream online and fall back to the original preview clips. Offline downloads still contain the original library. Jumping jacks are gallery-only. Step jacks remain unchanged.

Run `python render.py` inside illustrated/ with Pillow and FFmpeg (libx264) installed to rebuild the muted H.264 loops.
