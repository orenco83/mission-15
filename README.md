# mission-15

## Codex handoff
MISSION 15 is a mobile-first eight-week beginner calisthenics PWA. Version 1.2. See AUDIT.md for deployment checks and device limitations. Serve locally with `python3 -m http.server 8000` and open http://localhost:8000. Entry point index.html loads media.js and app.js for media selection and workout logic. The file guided.js adds guided training; manifest.json, icon.svg and sw.js support installation/offline use. Read AGENTS.md, PRODUCT_REQUIREMENTS.md, ARCHITECTURE.md, ROADMAP.md, ASSET_POLICY.md and TEST_PLAN.md before changes. First stabilize and test existing functionality. Realistic animation prototypes are not committed and require transfer or regeneration and review. Intended live URL: https://orenco83.github.io/mission-15/.

## Regression tests
See [TEST_PLAN.md](TEST_PLAN.md) for local Chromium setup and [AUDIT.md](AUDIT.md) for findings. Bump the worker cache when changing any shell asset.
