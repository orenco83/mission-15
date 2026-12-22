# MISSION 15 delivery plan

The live GitHub Pages release includes 56 sessions, 27 illustrated and realistic exercise previews, guided and manual timers, optional voice, side tracking and local history. Professional assessment of movement quality and physical device testing are open. The following sequence keeps the existing site usable throughout migration.

| Milestone | User outcome | Exit criteria |
|---|---|---|
| 1.x stabilization | Finish safely on a real phone | Test Safari, installed PWA and Android Chrome. Address timer and media failures. Review all technique cues and movements before promoting previews. |
| 2.0 foundation | Keep progress when changing devices or domains | One tested history contract, additive backup transfer, reproducible web and mobile assets. Establish a permanent nonproduction URL before changing the public host. |
| 2.0 shared client | Same workout experience on three platforms | Extract the timer and program, introduce React one screen at a time and run packaged builds on iOS and Android. |
| 2.1 accounts | Sign in optionally and recover history | Guest workouts remain available offline. Account isolation, migration consent, deletion, recovery and conflict tests pass. |
| 2.2 experience | Choose a program and build a routine | Onboarding, dashboard, accessible completion summary, calendar, notifications and opt-out controls. |
| 2.3 training | Adjust difficulty safely | Reviewed alternatives and progression preserve the original 15-minute plan. |
| 3.0 store release | Install a signed app | TestFlight and Play closed testing, privacy disclosures, crash recovery, accessibility and review approval. |
| Later | Evaluate subscriptions and health integrations | Validate demand, privacy obligations and cost before committing. |

## Prioritized backlog

Work from the top within each priority. IDs stay stable across releases. Each entry names a testable completion condition.

| ID | Priority | Work and acceptance | Depends on |
|---|---|---|---|
| F01 | P0 | Shared history validator and storage adapter, additive import and separate-origin transfer test. Existing JSON round-trips. | In this PR |
| F02 | P0 | Web and bundled assets from one source. Verify offline assumptions and exclude development files. | In this PR |
| S01 | P0 | Deploy a separate Firebase Hosting staging site. A tester can open it without a ChatGPT account. Show build SHA and verify rollback. | F02, owner project selection |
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
| R02 | P2 | Deliver local reminders, haptics, screen wake controls and accessible onboarding. | C03 |
| R03 | P2 | Run TestFlight and Play beta. Validate store policies, data disclosures, offline upgrades and account deletion. | R02, S03, A04 |

P0 protects existing users and validates the platform. P1 builds shared capabilities. P2 covers rollout and product expansion. P0 device and professional review can proceed alongside client engineering.
