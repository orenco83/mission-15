# Cloud and native rollout

## Operating model

Use one repository and one Firebase provider with isolated environments. This PR prepares files locally. It creates no Firebase projects, store registrations, login providers, billing commitments or DNS changes. GitHub Pages remains the live origin. A release to a different hostname cannot read its history.

| Environment | Destination | Data and release policy |
|---|---|---|
| Development | Loopback servers, later Firebase Emulator Suite | Synthetic fixtures only. No production credentials. |
| Staging | Dedicated Firebase project with a stable Hosting URL | Push reviewed candidate builds automatically after tests. Use test accounts only. The URL is public, even if obscure. |
| Production | Current Pages site, later separate Firebase project and domain | Promote an identified tested artifact after approval. Restrict deploy identity to this environment. |

## Reproducible build

Use Node 22 or 24, npm and Python 3.12. Install Chromium and Playwright as described in TEST_PLAN.md.

```sh
npm ci --ignore-scripts
npm test
python scripts/check_builds.py
python -m unittest -v
```

Commit history-store.js with src/history-store.ts. After compilation check for drift with `git diff --exit-code -- history-store.js`. Keep dist/ disposable and never add secrets to the checkout. The build rejects unexpected files under its targets. To inspect the candidate locally, serve with `python -m http.server 8000 --bind 127.0.0.1 --directory dist/web`. Serve dist/mobile on port 8001 to simulate the bundled origin. Browser testing cannot validate a native bridge.

## Next release sequence

1. Confirm the owner-controlled Google account, staging and production project names, data residency requirements, custom domain ownership and native application identifiers. Choose the database region before creating Firestore. Start with Hosting alone on a no-billing plan where supported.
2. With the Firebase CLI installed, use `firebase emulators:start --only hosting --project demo-mission15` from the built checkout. Verify root navigation, manifest, install, both galleries, MP4 range requests and the worker upgrade. firebase.json only points at dist/web. Do not deploy repository files or dist/mobile.
3. Set up the staging project. Use a separate deployment identity with least privilege and short-lived workload federation. Keep credentials out of pull requests and client bundles. Use explicit project IDs on deploy, with no default production target. Record commit, build digest, previous release and URL. Do not expose real user data through staging.
4. Require the build and regression commands above before deployment. Validate on devices and rehearse rollback to the previous Hosting release. A service worker update may wait for all open clients to close. Verify cached assets as well as the server response.
5. For iOS and Android, add Capacitor with webDir set to dist/mobile and no live server URL. Build once, sync both platforms, then use Xcode on macOS and Android Studio for device tests. Verify local file access, native authorization redirects, speech, interruptions and signing on each platform. Store binaries need separate release pipelines.
6. Keep database access disabled until owner-only security rules and emulator tests pass. Follow ARCHITECTURE.md for consent, guest migration and conflict policy. Before accepting real accounts verify password recovery, export, deletion, data retention, region and privacy disclosures. Release a stable transfer flow before changing the main domain.

## Data transfer and rollback

1. In the original browser or installed app, open Progress and export a JSON backup. Protect it like personal fitness data. Keep the old installation and its site data.
2. At the destination export any existing history, then choose **Progress → Import missing sessions**. Check the number being added and the list of conflicting days before confirming. The destination keeps conflicting sessions intact. A second import should add nothing. **Restore backup** replaces all records and is a separate operation.
3. Verify completion counts, sample rounds, side values, effort and metrics. Device preferences, offline downloads and running clocks are outside the history file. Export the combined history at the destination. Keep both originals until verified. Never send backups in URLs or telemetry.
4. If migration fails, return to the old origin. Do not clear storage or force a redirect. Before rolling back a release, preserve new data with a fresh backup. Resolve conflicting sessions individually before overwriting any history.

## Cost controls

Use the local toolchain first. Track [Firebase pricing and quotas](https://firebase.google.com/pricing) before activating services. Hosting transfer, database reads, SMS, backend jobs, CI minutes and native signing are separate cost drivers. Estimate monthly transfer using measured bytes per active device multiplied by fresh downloads and update frequency. The bundled variant includes both libraries. Avoid uploading videos to Firestore. Verify eligibility and current [Apple](https://developer.apple.com/programs/enroll/) and [Google Play](https://support.google.com/googleplay/android-developer/answer/6112435) fees before enrollment.

Keep paid services disabled by default. Before attaching billing agree on a monthly budget, resource limits and alerts at 50%, 80% and 100%. Budget alerts do not cap spending. Review transfer and database operations weekly during beta. Pause costly features if thresholds are exceeded.

## Firebase staging connection

The dedicated Firebase Hosting project is `mission15-staging` (51555941406). Production remains GitHub Pages. The setup is independent of app user authentication. It does not enable billing, Firebase Authentication, Firestore or analytics.

1. The project owner reviews `scripts/setup-staging.sh` and runs it with Bash in Google Cloud Shell, signed in to the account that owns the staging project. Use the reviewed commit. Never paste credentials into a chat or repository. The script verifies both project identifiers, enables the required APIs, checks or creates the default site, and sets up a dedicated workload identity pool, provider and service account. Reserve these names for this integration. Allow a few minutes for IAM propagation.
2. Limit writes to the staging branch to trusted maintainers. Only push reviewed commits to staging. The GitHub OIDC provider checks the immutable repository and owner IDs, branch, workflow path and event. The service account has Hosting Admin for this staging project only. Never create JSON service account keys. Keep this pool dedicated to one provider.
3. Push the reviewed candidate to the staging branch. This runs the verification job without Google permissions. On success the deploy job builds the same commit in a fresh checkout, labels the staging shell, obtains short-lived credentials and deploys only Hosting. Manual dispatch is available once the workflow exists on the default branch and requires selecting staging. Pull requests and main cannot trigger a deployment.
4. Check Actions for a successful release, then visit https://mission15-staging.web.app/?review=1&illustrated=1 and confirm the staging banner matches the commit. Close older tabs to activate a waiting service worker. Use synthetic data only. Check video range responses on the real host and iPhone. The local Hosting emulator served full MP4 responses in testing.
5. Roll back using Firebase Hosting release history. For access revocation disable the github provider in m15-gh-staging and remove the staging service account's Hosting Admin grant. Do not change production.

To rehearse packaging locally, run `npm test` then `GITHUB_SHA=$(git rev-parse HEAD) node scripts/stage.mjs` and `python scripts/check_builds.py`. Run a normal build to restore unlabeled output.

## Accounts beta on staging only

The GitHub identity still only manages Hosting. No service-account key or administrator token belongs in this repository or the client. Use synthetic data only.

1. Under Authentication in the mission15-staging Firebase console, enable email/password (password sign-in) and Google. Choose an authorized support email. Verify mission15-staging.web.app appears under authorized domains. No phone or billing setup is needed.
2. From the reviewed staging checkout in Google Cloud Shell, run `bash scripts/setup-accounts.sh`. The owner script checks project 51555941406, enables Firestore and Rules APIs, creates the default Standard database in us-central1 if the project has no databases and publishes owner-only rules if there is no release. It stops on another region or different rules. Never switch to test mode. Confirm permission restrictions before entering anything sensitive.
3. Test registration, verification and sign-out with a test address. A second device must sign in to the same account and independently enable sync. Test Google popups in Safari and installed mode. Check reset links, export, deletion and quota usage. Local emulators do not establish that hosted OAuth, email or production mobile behavior works.

### Data model and limits

Display names live in Firebase Authentication. A signed-in account opens its own browser storage namespace. Guest records remain under mission15-v1 and are copied only on request. There is no background upload until the verified user enables sync on that device. Profile names, voice and media preferences are outside workout sync. Sync includes measurements and side logs. Signing out hides local account history but retains it on this browser. Avoid shared devices.

This beta stores one bounded JSON snapshot and a monotonically increasing revision at users/{uid}/cycles/legacy. Owner-only Firestore rules gate verified users and disallow queries. They validate the envelope, revision and size. Clients validate the v1 payload before use. This is a temporary design for a single eight-week cycle. Do not enable public production registration until backend payload validation, deletion across devices, revocation and retention policies are reviewed.

After opt-in, sync runs on launch, foregrounding, reconnect and idle saves, with a manual Sync now button. Independent days merge. Conflicting days require a manual choice. Restoring a local backup does not delete absent remote sessions. Export before resolving conflicts. A single write transaction checks the remote revision. Local edits persist offline. This is not live collaborative editing. Avoid writing from two tabs of the same browser. A recent sign-in is required to delete the cloud snapshot and account. Those two operations are not atomic. Clear local history on other devices after deletion.

## Dedicated staging infrastructure authorization

This branch is for staging configuration only. Do not merge it into the application branches. Read the root `authorize` script before running it. In Google Cloud Shell open the staging-infra branch and run `bash authorize` from the repository. Use the owner account for mission15-staging. The script verifies project 51555941406 and asks for explicit confirmation. Reserve the new service account, role and pool exclusively for this workflow. Never share login codes or credentials.

The custom role permits Firestore database listing, metadata and creation, rule publication and Firebase Authentication configuration. It omits document operations, database deletion, billing, IAM administration, user administration and OAuth secret retrieval. Rules publication can change access to data. Auth configuration can affect sign-in security. Restrict branch writes to trusted maintainers. Users with write access to staging-infra can change the workflow. The separate hosting branch and production have no access to this identity.

The bootstrap enables APIs and grants the role. It does not deploy a database. After authorization push a reviewed commit to staging-infra starting its subject with `[apply staging]`. Other pushes run validation only. The first apply creates the default Standard database in us-central1 if none exists, publishes the checked-in rules and configures email/password if Authentication is initialized. The workflow stops on an unknown ruleset or an unexpected database. Before updating rules review the diff, test in emulators, and pin PREVIOUS to the SHA-256 of the trimmed deployed rules source. Check that the application and infrastructure branches carry the same approved rules.

If Authentication is uninitialized the owner must select Get started in the Firebase Console. The owner chooses the Google sign-in support email and any required OAuth consent. No Identity Platform upgrade is automated. No cloud billing account is linked.

To revoke the dedicated role and disable this identity run `bash authorize revoke` in the same checkout. This leaves existing Hosting, database, rules and sign-in configuration intact. Local checks are `python3 scripts/test_infra.py`, `python3 scripts/check_authorize.py`, `bash -n authorize` and actionlint. These use fixtures and do not confirm live authorization.
