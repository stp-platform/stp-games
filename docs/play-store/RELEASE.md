# Storybook Pinball first Google Play release

Package `ca.senttech.games.flipper`. First upload goes to **Internal testing** with billing off and
all ten tables free. The two complete listings and proposed Console answers are in [STORE.md](STORE.md)
and [FORMS.md](FORMS.md).

## Shortest path to the first signed AAB

| Who | Step | Owner’s yes |
| --- | --- | --- |
| Owner | In `stp-platform/stp-games`, create the GitHub environment `games-android`. Restrict deployments to `main` and require approval by the appropriate reviewers. A read-only GitHub check on 2 January 2027 found no environment with that name. | Yes |
| Owner and swarm | Create and back up the shared upload key using [the owner commands and recovery instructions](../../android/README.md#owner-upload-key). The four environment secrets are `ANDROID_KEYSTORE` (base64 PKCS12), `ANDROID_STORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD`. Run the separate `enable` step after backup and secret verification to set `ANDROID_SIGNING`. It was absent in the read-only check. | Owner approved creation. Swarm reviews and runs the setup. Review before enabling signing. |
| Conductor | Merge the reviewed branch into `main`. The pinball version code is now **20190**, above 20189. Before signing, compare it with the highest code already used for this package in Console and raise it if necessary. `CONTACT_EMAIL` is set to `contact@sent-tech.ca`. Both privacy URLs returned HTTP 200 on 2 January 2027. | Owner confirms any existing Play version code and approves deployment to the signing environment |
| Conductor | Manually run **Actions → Android → Run workflow** on `main`, set `game` to `flipper` and leave `play_billing` off. Once the protected job is approved, download the sole AAB from `android-signed`. Get the icon, feature graphics and phone captures from `android-store-pictures`. | Yes for the signing approval |
| Owner | Open or create the free app in Console. Go to **Testing → Internal testing → Create new release**, keep Google’s generated Play signing key, upload the one signed AAB, add the tester list and release notes, then start the internal rollout when the Console allows it. Use listing A if the Console asks for listing fields. | Yes before upload and rollout |
| Google | Accept the upload signed with our upload key and sign the version distributed to testers with the separate Play app-signing key. | — |

Choosing Google’s generated key leaves the signing requirements above in force. The key that signs
the first AAB becomes our upload key. Google creates and holds the separate distribution key.
There is no private app-signing key to export to Google, and the Play app-signing fingerprint can
follow the upload. Use **App integrity → App signing → App signing key certificate → SHA-256** for
Digital Asset Links. `/.well-known/assetlinks.json` returned HTTP 404 on 2 January 2027. The conductor
should add the Play fingerprint to `android/fingerprints.json` and deploy it before checking fullscreen
on an installed build. [Android Play App Signing, checked 2 January 2027](https://developer.android.com/studio/publish/app-signing#configure-play-app-signing)

## Recommendations for the owner’s open decisions

| Point | Recommendation | Basis and owner confirmation |
| --- | --- | --- |
| Countries | Start with Canada for the first public rollout. | French and English listings and Canadian-dollar pricing fit the initial market. The owner confirms licensing, distribution, support and any expansion. |
| Free first and purchase later | First internal pinball build with all ten tables free. Keep the ski and kart apps free. Enable the pinball purchase only after a separate internal billing trial. | The free path avoids merchant setup before first upload. The paid build requires signed-device purchase, refund, parental-gate and Play review checks. |
| Currency | Use CAD for the initial Canadian offer. Verify both CAD 0.20 and CAD 0.50 in Console before promising them. | Play sets the actual amount. The owner changes the one-time product price after checking sales. |
| Rating answers | Declare a game with no ads or chat. Describe pinball’s illustrated peril and weapon props, ski falls and contact, and kart slapstick as shown. | The owner classifies the actual content in IARC. Google returns the rating. Use [the proposed answers](FORMS.md). |
| Age 13+ | Keep 13+ as a proposal until the owner confirms the actual Play audience. | The web ski listing explicitly starts at age seven. If the Play app is also aimed at children, declare the applicable ages and meet Families requirements before launch. |

## Before promotion or a billing trial

- **Owner and saved-data team** approve the saved-data changes below for the release comparison.
  The owner confirms the audience, territories, rights, privacy facts, content rating, listing and
  Data safety answers before promotion. The internal-only track has a Data safety exemption.
- **Conductor** confirms the Play-signed device results below and keeps the web release live for at
  least two weeks before public promotion. If the account is personal and was created after
  13 November 2023, the owner runs the required closed test with 12 testers opted in for 14
  consecutive days and requests production access. Google decides access. [Play testing requirements, checked 2 January 2027](https://support.google.com/googleplay/android-developer/answer/14151465)
- **Owner** approves a billing trial, the parent gate, actual audience and Families answers, paid rights
  for the game and audio, countries and currency. Set up the one-time `flipper_all_tables` Buy option
  with multiple quantities off and use license testers with a test payment method. Verify the
  opening CAD 0.20 and later CAD 0.50 prices in Console. The owner reviews sales around 1,000 buyers
  and approves and makes the price change manually. [PURCHASE.md](PURCHASE.md)
- **Conductor** deploys the privacy update and verifies `payment=(self)` on the app shell. For an
  approved paid trial or release, select `play_billing` explicitly on both the manual Android and
  Release dispatches. Install the Play-signed version, run the checks below, and capture the locked
  chooser for listing B. The owner approves activation and any public promotion.

## Signed-device acceptance

- Install through Play using a license tester. Cold-launch and verify verified fullscreen Flipper,
  settings navigation, system Back and privacy links. Test ordinary browser, installed PWA and
  copied launcher URL. All ten must play in the browser. Confirm both other Android games stay free.
- With billing on and a fresh Play account, verify Treasure Island and Twenty Thousand Leagues
  play and the other eight are visibly locked. Check launch with Play absent, slow and offline,
  plus a remembered locked table from an earlier browser visit. Verify the original two can play
  once downloaded.
- Verify that no purchase controls or price appear before the configured parent code succeeds.
  Exercise wrong code, no code, settings access by arithmetic without the option to create a PIN,
  and a code configured on the regular site before relaunch. Exercise cancellation, Play approvals
  for supervised accounts, pending approval, decline, a successful purchase and a repeated attempt.
  Verify that a pending payment keeps a second payment unavailable until a fresh ownership check succeeds. Check Play shows one order for the same SKU.
- Verify acknowledgement on Play against the documented deadline. Confirm all ten tables unlock.
  Open the paid tables to download their files, force-stop, switch to airplane mode and cold-launch
  to play. Restore on a second device or after clearing Chrome site data with the same Play account.
- Refund and revoke a test order in Console. Verify that it remains playable while offline and
  relocks after Play no longer reports the purchase. Check account switching and stale or missing
  replies separately. Record device, Android, Chrome, track and actual observed behaviour.
- For a public off build, verify ten free tables in the installed app and paste the off copy.
  For public paid release, verify accepted Canadian prices and Families review. The signed-device
  purchase, restore and refund flow remains unverified before those tests.

## Saved-data record for review

Browser localStorage key `stp-games.flipper.play-entitlement.v1`, schema version **1** in
the key. The only stored value is the literal string `true`, meaning Play returned an owned
and acknowledged unlock at the last successful check. Absence means there is no offline grant.
It stores no SKU, purchase token, order, price, Play account or date. A successful online
negative check removes the key. Clearing the origin’s site data clears it with the game data.
The Flipper Play build is the only consumer. The record is registered at device scope in
`src/core/storage.ts`. The key and its storage access live in `src/shell/flipperPurchase.ts`,
and `src/games/flipper/memory.ts` writes the record. The release agreement must name the
changed protected files and cover the exact pair of release versions.
