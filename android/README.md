# Three Android apps, one project

One Trusted Web Activity per game of `android/games.json`, each opening straight on its game of
`https://games.sent-tech.ca`, full screen (standalone display: no browser bar once the origin is
verified, system bars kept), with its own name in French and English, its own colours, its own icon
and its own splash.

## The one data file

`android/games.json` holds, for each game: its `id` on the site, its `package`
(`ca.senttech.games.<name>`, letters only), its `code` (the version code of its package at Google),
its French and English `titles`, its `start` address (the site, the mark `?app=<id>` that keeps the
visit on this game alone, and `#/jeu/<id>`), its `colours` and its declared `age`.

**A package name is permanent once the app is registered. The ski package replaces the boat in this
project and still needs registration in Play Console.**

| id | package | code | fr | en | age |
| --- | --- | --- | --- | --- | --- |
| `flipper` | `ca.senttech.games.flipper` | 20190 | Flipper des histoires | Storybook Pinball | 13+ |
| `degringolade` | `ca.senttech.games.gommebrulee` | 20189 | Gomme brûlée | Burnt Rubber | 13+ |
| `par-les-cornes` | `ca.senttech.games.parlescornes` | 20189 | Par les cornes | By the Horns | 13+ (proposed) |

`scripts/android-games.mjs` validates the file and generates Android resources.

- `node scripts/android-games.mjs check` validates it and checks that each id is a game of the site.
- `node scripts/android-games.mjs res` writes the resources of each game (names in both languages,
  colours, the web relation of the site) into `android/app/generated/<id>/res`, which
  `android/app/build.gradle` wires into one product flavor per game. The folder is not committed.

The Android workflow runs `scripts/android-shots.mjs` after the site build and Chromium
installation. It captures six portrait 1080×1920 pictures of each game in play, in each
language. With `scripts/android-store.mjs` it also renders the 512×512 icon and five adaptive
foreground densities from the actual 3D models, and one 1024×500 game scene with the localized
title for each language. Outputs go to `android/store/<id>/` and the generated resources.

## Flipper purchase switch

Set `VITE_PLAY_BILLING=1` for **both** Vite and Gradle to build the internal billing
variant. In Actions, select `play_billing` on both the manual Android and Release
dispatches for an approved billing trial or release. The hosted web app must carry the
billing code for the enabled TWA. Regular releases and tag builds compile it out. Only the enabled Flipper
wrapper loads Android Browser Helper Billing and adds `&billing=play` to its launcher query.
The site checks for the wrapper’s app referrer and standalone display before applying locks.
The permission audit requires `com.android.vending.BILLING` only for the enabled Flipper bundle.
Follow the approval and device checks in [the release checklist](../docs/play-store/RELEASE.md).

For local phone captures and the browser regression check, build the enabled web variant
and run `node scripts/android-play-billing.mjs browser on` under the local test wrapper. The script
simulates the launcher and Play, and saves the French and English screenshots in `tmp/android`.
The Play billing proof workflow runs both modes and publishes the enabled phone captures.
It discovers each app's proof scripts by its ID in `android/games.json`.
Pass `off` when verifying the default build.

## `/.well-known/assetlinks.json`

`node scripts/android-games.mjs assetlinks` writes `public/.well-known/assetlinks.json` from the
packages of `games.json` and the SHA-256 certificate fingerprints that Google Play gives, which the
owner puts in `android/fingerprints.json` (`{ "<package>": ["AA:BB:…"] }`). As long as there is no
fingerprint, the file is absent — and the command removes a stale one.

The release archive checker (`scripts/deploy/publisher/release-check/archive.mjs`,
`validateEntryPath`) refuses every path segment that starts with a dot — except this exact regular
file, `.well-known/assetlinks.json`, which it lets through for the manifest and the archive alike;
its folder, its neighbours and the same name elsewhere or in another case stay refused. The nginx
of `deploy/site/nginx` serves it with an exact `location = /.well-known/assetlinks.json`, from the
current release only, so a removed fingerprint is not served out of the former release. The file
therefore goes through the signed release pipeline like any other file of `public/`: run the
command, then build and deploy the web site. Without a valid asset links file, Android opens the
site with the browser address bar instead of full screen.

## Build

No Gradle wrapper and no binary in the repository: the workflow downloads the pinned **Gradle
9.6.0** — the minimum and default version AGP 9.5 asks for, per its release notes — and verifies
its SHA-256 before use (`scripts/deploy/install-tools.sh`, tool `gradle`). The picture script uses
the **sharp** of `android/tools/`, pinned to an exact version with its committed lock and installed
with `npm ci --ignore-scripts`: sharp's prebuilt binaries come with its optional dependencies, so
no install script runs. The Android workflow (`.github/workflows/android.yml`, manual dispatch or
a `try/android*` branch)
checks the data file, makes the resources and the store pictures, and builds the release bundles.
Set `game` to one registered game ID on manual dispatch to build and capture only that app. Leave it
blank for an unsigned trial of all three. The permission audit reads the package and permissions
from each built manifest, requires exactly one bundle per selected package, and refuses any permission we
did not choose. The baseline is `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` from androidx.core.
The audit also requires Play Billing permission for the enabled Flipper bundle. The workflow uploads
two artifacts, kept 7 days:

- `android-unsigned` — one bundle per selected game, in `app/build/outputs/bundle/<id>Release/`.
  `versionName` comes from the root `package.json`; `versionCode` is the `code` of the package in
  `games.json`. Each package has its own version space at Google, and its code alone grows: before
  each upload of an app, raise its `code` in `games.json` above the last code uploaded for that
  package — Google refuses a code that is not higher, and none above 2100000000. An update of one
  app alone (an Android-only fix, for instance) needs no new version of the site.
- `android-store-pictures` — the store pictures of `android/store/<id>/`.

**Signing.** A **manual dispatch on `main`** with a single `game` and repository Actions variable
`ANDROID_SIGNING=enabled` can sign the one audited bundle. The owner restricts `games-android` to
`main` and is the required reviewer for every signature. The unsigned build posts the app,
version name, version code and commit in French and English in the run summary. Only the
signing job uses `games-android`. GitHub holds its secrets until the owner approves that run.
**Only the owner approves, by hand, in GitHub. Do not approve `games-android` through an API,
script or workflow.** In the environment settings, turn off administrator bypass. The same
owner can dispatch and approve because `prevent_self_review` is explicitly `false`.
The job publishes `android-signed` with one
AAB that matches `ANDROID_UPLOAD_CERT_SHA256`. Actions supplies the protected secrets to the
signing step. The step removes their export before launching tools, passes passwords to jarsigner
through file descriptors, and deletes the decoded PKCS12 as soon as jarsigner returns, with a trap
for errors. It also refuses
while `CONTACT_EMAIL` is empty in `src/pwa/privacy.ts`
(`node scripts/android-contact.mjs`): the store listings need the privacy policy URL, and the
pages and their links stay hidden without a contact. For the first Flipper upload, select `flipper`,
leave `play_billing` off and follow the [internal test checklist](../docs/play-store/RELEASE.md).

Locally, with JDK 21 and Gradle, run `node scripts/android-games.mjs check` and
`node scripts/android-games.mjs res`, then `cd android && gradle :app:bundleRelease`.

### Owner upload key

The owner has approved creation. Swarm reads the script and then runs it on the owner’s machine
with `gh` authenticated for repository settings. One RSA 2048 upload key with certificate common
name **16987231 Canada Inc.** will serve all three apps. Google still generates a separate Play
app-signing key for each package. The script uses OpenSSL for key generation, plus Git and GitHub CLI. Google
requires an RSA upload key of at least 2048 bits, and JDK 21 `jarsigner` reads PKCS12.
[Google Play Help](https://support.google.com/googleplay/android-developer/answer/9842756) · [JDK 21 jarsigner manual](https://docs.oracle.com/en/java/javase/21/docs/specs/man/jarsigner.html)

Run from the checkout. The commands below use a systemd user unit with swap and core dumps
disabled. The script checks its own cgroup v2 and accepts a readable `memory.swap.max` of `0`
there or in an ancestor. This allows the existing `/dev/shm` tmpfs with active host swap.
A writable `noswap` tmpfs or ramfs also works. GitHub refusal of the owner reviewer stops
setup. `status` shows the reviewer and the value of `prevent_self_review`.

```sh
KEY_SCRIPT="$(realpath scripts/android-upload-key.sh)"
KEY_DIR=/home/antoinefa/archives/android-upload-2701
BACKUP=/home/antoinefa/src/ubuntu/janitor/sae1-copie.sh
RESTORE=/home/antoinefa/src/ubuntu/janitor/sae1-restauration.sh
bash "$KEY_SCRIPT" environment --reviewer rhanka
```

```sh
systemd-run --user --pipe --wait --collect -p MemorySwapMax=0 -p LimitCORE=0 \
  --setenv="PATH=$PATH" \
  bash "$KEY_SCRIPT" setup "$KEY_DIR" --backup-command "$BACKUP" --restore-command "$RESTORE"
bash "$KEY_SCRIPT" status
systemd-run --user --pipe --wait --collect -p MemorySwapMax=0 -p LimitCORE=0 \
  --setenv="PATH=$PATH" \
  bash "$KEY_SCRIPT" enable "$KEY_DIR" --restore-command "$RESTORE"
```

1. `environment` configures the exact `main` branch policy and reads it back. The selected reviewer
   must be a verified repository owner.
2. `setup` creates the key, password and recovery tar in a fresh `0700` directory under `/dev/shm`.
   It calls the backup executable directly and waits for it to finish. On success, `setup` saves
   `upload-backup.sae1` and the public `upload-certificate.pem` in the new owner directory outside
   Git and `/tmp`, both `0600`. It restores a private RAM copy of the candidate and the final backup separately
   and compares both results byte for byte with the source archive before sending the four secrets
   over standard input. Both password secrets carry the generated PKCS12 password. Keep the public
   SHA-256 fingerprint printed by setup in a separate release record.
3. `status` prints names and dates. Copy the encrypted backup to separate owner-controlled
   storage and keep access to swarm’s decryption key. The public certificate is for Play
   upload-key registration and recovery.
4. `enable` authenticates and recovers the original backup into RAM, checks the public certificate,
   confirms the four secret names and publishes `ANDROID_UPLOAD_CERT_SHA256` before setting
   `ANDROID_SIGNING=enabled`. The script checks the policy again after writing secrets or enabling
   signing and rolls back those writes if the checks fail. The workflow requires a manual dispatch
   on `main` with one app and verifies the bundle signer against the fingerprint.

The backup executable receives two arguments in order, the clear tar path and a fresh ciphertext
destination. Both are in the private RAM directory. The restore executable receives a ciphertext
path and a fresh destination in RAM for the authenticated `0600` tar. Each adapter runs in its
own process group with a 120-second limit. It receives a minimal `PATH` starting with the
directory of the active Node executable, and RAM-backed `HOME`
and `TMPDIR`, with output suppressed. Use the reviewed adapters. They run as the owner and
must keep clear data in the supplied RAM directory.

Normal exit, errors, interrupt, hangup and termination remove the RAM files. SIGKILL can leave
the private directory in RAM until it is manually removed or the machine reboots. Power loss
clears RAM. Setup reports and refuses an existing upload-key RAM directory owned by the caller.
Confirm no run is active before removing a reported directory.

If secret installation fails after the backup is saved, keep the original directory and use
`resume` to install the same four secrets. If the public certificate is missing, append
`--expected-cert-sha256 FINGERPRINT` using the fingerprint kept in the release record.

```sh
bash "$KEY_SCRIPT" status
systemd-run --user --pipe --wait --collect -p MemorySwapMax=0 -p LimitCORE=0 \
  --setenv="PATH=$PATH" \
  bash "$KEY_SCRIPT" resume "$KEY_DIR" --restore-command "$RESTORE"
bash "$KEY_SCRIPT" status
systemd-run --user --pipe --wait --collect -p MemorySwapMax=0 -p LimitCORE=0 \
  --setenv="PATH=$PATH" \
  bash "$KEY_SCRIPT" enable "$KEY_DIR" --restore-command "$RESTORE"
```

If the backup check fails, the script sends no secrets. Retry with a new directory or remove the
empty owner directory before retrying.

To disable signing and remove the GitHub setup, run `bash scripts/android-upload-key.sh undo`.
It removes the signing switch, the public fingerprint variable, the four secrets and the dedicated environment.
It leaves unrelated environment settings alone and reports them. It cannot recall artifacts,
cancel existing runs, change the upload key registered in Play, or erase backup copies.

## The Android level Google asks for

Read at the source on **2026-12-30**:
- <https://support.google.com/googleplay/android-developer/answer/11926878> (Play Console Help,
  « Target API level requirements for Google Play apps »);
- <https://developer.android.com/google/play/requirements/target-sdk>.

Since **31 August 2026**, new apps and app updates on Google Play must target **Android 16 (API
level 36) or higher**. The three apps target API 36 (`targetSdk = 36`, `compileSdk = 36`,
`minSdk = 26`), which satisfies the requirement today; the source and the date are also written at
`targetSdk` in `app/build.gradle`. Check the source again before each release.
