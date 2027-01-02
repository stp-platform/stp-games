# Answers to the Play Console forms — facts of the code only

For the three apps of `android/games.json`. Each answer below states the fact in the code that
supports it; the owner confirms the final answers in the console, which computes the ratings.
Markers `[TO CONFIRM]` are judgments only the owner can make.

## Storybook Pinball Console worksheet

Start with **Internal testing, purchases off**. Use the paid answers only for a later approved
billing build. Google may show additional questions based on earlier answers or account status.

| Console question or field | Proposed answer | Fact behind the answer | Confirmed by |
| --- | --- | --- | --- |
| App name, default language, translations | Flipper des histoires (French Canada), with Storybook Pinball (English Canada). Choose French Canada as the default. | Both languages are available throughout the app. Both listings are complete in [STORE.md](STORE.md). | owner for default language |
| App or game and category | Game, Arcade. | Touch-controlled pinball with ten story tables. | |
| Free or paid download | Free in both variants. | The proposed purchase is a separate one-time unlock. | |
| Package, AAB, version code | `ca.senttech.games.flipper`, the sole signed AAB with version code 20190. | `android/games.json` declares the package and code. A single-app dispatch builds and audits its bundle. | owner to confirm the highest code already used |
| Play App Signing | Keep the Google-generated app-signing key and sign the upload with our upload key. | The Play distribution key and our upload key have separate roles. [Play App Signing](https://developer.android.com/studio/publish/app-signing) | owner |
| Release track, name, and notes | Internal testing. Name `20190 internal` and paste `Ten free pinball tables. This build has no in-app purchases.` / `Dix tables de flipper gratuites. Cette version ne contient aucun achat intégré.` | The first bundle has billing off. The notes describe the actual build. | owner for rollout |
| Testers and feedback contact | Use the owner’s email list or Google Group and approved feedback contact. | Tester membership and the invitation link are configured in Console. | owner |
| Store assets and listing text | Use [listing A](STORE.md#a-internal-test-purchases-off) now and [listing B](STORE.md#b-purchase-enabled-release) for billing. Add the matching icon, feature graphics and screenshots. | The Android workflow produces localized artwork and gameplay captures. | owner for final selection |
| Store contact details and developer identity | Confirm the publisher’s identity, contact email, website and any public phone or address fields shown. Proposed contact `contact@sent-tech.ca` and site `https://games.sent-tech.ca/`. | The contact is configured in the app, and the site is live. Required legal and account fields depend on the owner’s account. | owner |
| Developer verification and EU trader status, if shown | Complete the account verification and declare the publisher’s actual status and contact details. | These answers depend on the owner’s account and legal status. | owner |
| Privacy policy URL | `https://games.sent-tech.ca/confidentialite.html` for French, `https://games.sent-tech.ca/privacy.html` for English. If only one URL is accepted, use the default listing language. Review the updated policy before a paid release. | Both URLs returned HTTPS 200 on 2 January 2027. Billing-specific draft language is in the bilingual privacy files. | owner for publisher policy and later update |
| Does the app contain ads? | No. | No ad SDK or ad identifier permission. | |
| Does the app use the advertising ID? | No. | The Android manifest removes the permission, and the bundle audit rejects it. | |
| App access or restricted functionality | Testing with billing off needs no account or special instructions after installation. For billing review, disclose the parent PIN gate and provide working reviewer instructions for the paid features. | The free app opens the game. With billing on, eight tables need Play ownership and the purchase panel first needs an existing parent code. | owner for reviewer access when billing is on |
| Target ages, appeal to children, and Families requirements | Prior draft is 13+. Select only the age groups that reflect the actual audience and answer Families questions accordingly. | The metadata says 13+. Story themes, controls, and parent settings can appeal to children. The metadata alone cannot determine the intended audience. | owner |
| Content rating category and contact email | Game questionnaire. Use the responsible contact and let Console compute the rating. | The app is an arcade game based on classic stories. | owner for contact and rating review |
| IARC violence, weapons, fear, frightening content or blood | Describe mild illustrated story peril and weapon props. Confirm how Console classifies them. No blood or realistic injury observed. | Treasure Island has ship gun details. The Odyssey shows axes and describes an arrow passing through them. The ten stories include monsters and fairy-tale peril. | owner |
| IARC language, sex or nudity, alcohol or drugs, and gambling | Proposed No. Pinball scores do not pay out and the unlock is fixed. Review story text against the actual questionnaire. | The game uses short bilingual story text and drawings. There is no wager, payout, or randomly purchased item. | owner for final questionnaire |
| IARC user interaction, public user content, and location sharing | No for the observed deployment. | There is no chat or leaderboard. Rating comments stay local when the account service is unavailable. The anonymous live `/api/games/v1/me` probe returned HTML on 2 January 2027, which the app does not accept as an account response. | owner to confirm configuration |
| IARC in-app purchases and random purchases | Off: No. Paid: Yes for a fixed one-time unlock. Random purchases: No. | The paid product opens eight known tables for life. | |
| Data safety form | The internal-only track is exempt. Complete the form before closed, open or production rollout. | Google’s internal-only exemption applies to the Data safety form. [Google Play Data safety guidance](https://support.google.com/googleplay/android-developer/answer/10787469) | owner for Console state |
| Data collection, sharing, retention and purposes | Confirm hosting, ingress, cookies, logs, retention and disclosures before answering. Exclude gameplay data kept exclusively on device. For billing, review purchase history and Google Play handling in the signed variant. | The site receives IP and normal HTTPS headers. Gameplay data is stored locally in the observed deployment. Billing handles purchase verification through Play and keeps an offline ownership flag locally. | owner |
| Encryption in transit | Proposed Yes for app-to-site traffic. Confirm every service’s data handling before submitting. | The web origin is HTTPS, and Google Play handles payments. | owner |
| Account creation and deletion, data deletion requests | Play requires no game account. Confirm publisher-side deletion rights, contact and procedure for any retained data. | The observed account endpoint is unavailable to the app. Users can clear local app site data. Play handles Google account and order records. | owner |
| Sensitive permissions | No location, camera, mic, contacts or photos permission. | The permission audit allows only the chosen receiver permission and, for enabled Flipper, Play Billing. | |
| Government, health, financial, or news app declarations, if shown | Proposed No for each. Verify the wording in the Console. | The app provides pinball gameplay and offers one Play-processed table unlock in the paid variant. | owner |
| Distribution countries, availability and rights | Choose approved territories and confirm the rights to distribute the game, music and assets there. | Console manages distribution. The publisher holds or must confirm applicable rights. | owner |
| Paid variant product, price and tax setup | Later only. One `flipper_all_tables` permanent Buy product, multiple quantities off. Verify pricing support for CAD 0.20, then manually change to CAD 0.50 after reviewing the first 1,000 purchases. | Treasure Island and Twenty Thousand Leagues Under the Seas are free. Eight known tables unlock permanently. Pricing and merchant details are set in Console. [PURCHASE.md](PURCHASE.md) | owner |

## Data safety (all three apps)

The facts of the code today, with the accounts closed online. `[TO CONFIRM]` marks what only the
owner can confirm.

- The app is a Trusted Web Activity: it opens the site through the device's browser and collects
  nothing by itself. The advertising identifier permission (`com.google.android.gms.permission.AD_ID`)
  is removed in the manifest; Android backup is disabled (`allowBackup="false"`);
  `scripts/android-permissions.mjs` reads the manifest of each built bundle and refuses any
  permission not chosen.
- All game data — scores, rounds in progress, progress, ratings and their comments, sound, voice,
  language and view settings, parental settings and the parent code — stays in the browser's local
  storage, session storage and offline cache on the device (`stp-games.*` keys, `src/core/storage.ts`).
  With accounts closed online, the site uploads none of this game data. The content security policy
  permits connections only to the same origin (`connect-src 'self'`, `src/pwa/headers.ts`), where an
  account service could receive ratings and comments if enabled.
- Every request goes to the host, games.sent-tech.ca, which receives the usual connection data of
  any website: the requested address, the IP address, the browser headers. The files requested can
  show which games and languages the browser loads. `[TO CONFIRM]` what the host and the ingress in
  front of it log and keep, and for how long — a fact of the platform, not of the code.
- The requests fetch the site's own files and check for a newer version. When the page of a game
  opens (so at each start of an app), it also asks the host whether an account service exists: one same-site GET to
  `/api/games/v1/me`, with no body, which can carry cookies already present for that address. With
  the accounts closed online, no account answer comes back, the account panel stays hidden and
  nothing more is sent; the client would send ratings and comments only to such a service, if one
  existed (`src/shell/ratings/GameRating.tsx`, `src/shell/account/client.ts`).
  `[TO CONFIRM]` that no account service answers online today.
- No analytics, no advertising SDK, no third-party scripts. Spoken instructions use voices
  that run on the device (`localService === true`, `src/voice/voice.ts`) or recordings served by the site.

**Does the app collect or share any user data? — `[TO CONFIRM]` by the owner.** The app itself
collects nothing. With accounts closed online, game data stays on the device. The host receives
the usual connection data of every request. Whether that counts as collection for the console's form,
and the exact answer to paste, is the owner's call with the console's wording.

**Does the app contain ads? — No.** (no ad SDK; the ad identifier permission is removed)

**Summary to paste:** `[TO CONFIRM]` — written once the owner has confirmed the host's logging and
the absence of an account service online; the facts above are what it must say.

### Flipper with the purchase switch on

- Play processes the payment and supplies the price and current ownership. The app receives
  the product ID and Play's purchase response. The native Play Billing client uses the purchase
  token to acknowledge the unlock. The app sends no purchase data to the publisher’s site or any
  purchase backend, and does not save a token, payment details, price, or Play account identity.
- The origin keeps one local record, `stp-games.flipper.play-entitlement.v1`, containing the string
  `true` after Play confirms ownership. It is removed on a successful online check without
  ownership. Clearing site data erases it. An online restore is available with the same Play account.
- The existing local parent code protects the in-app path to Play checkout. Play may collect and
  expose order and payment information in its own systems. **[TO CONFIRM]** the data safety
  answers for purchase history and data handled by Play using the signed build and the owner’s
  actual Console access. Review Google’s current [data safety guidance](https://support.google.com/googleplay/android-developer/answer/10787469).

## Content rating (questionnaire answers, per app)

Common to the three apps:

- **Ads:** No. **Download price:** free. **In-app purchases:** Yes only for purchase-enabled
  Flipper. For the off build and the other two apps, No. If asked about random items, No. The
  one-time Flipper product opens eight known tables.
- **Users interact with each other / user-generated content shared with others:** No. Fact: the
  rating panel lets a player write a plain-text comment (500 characters at most) that is stored
  only in the device's local storage; with the accounts closed online, it is never transmitted or
  shown to anyone else (`src/shell/ratings/`). When the panel opens, the page asks the host whether
  an account service exists (one same-site GET, no body); the client would share ratings and
  comments only with such a service. There is no chat, no leaderboard, no sharing.
  `[TO CONFIRM]` that no account service answers online today.
- **Location, contacts, calendar, photos, microphone, camera:** not used. Fact: no such permission
  in the manifest; the permissions check refuses anything not chosen.
- **Target audience:** The prior draft used 13+ (26 Dec). **[TO CONFIRM]** the actual intended
  audience in the Console, including whether it includes children. Review the Families answers,
  parent gate and Play approvals in [PURCHASE.md](PURCHASE.md) before enabling billing.

**Flipper des histoires / Storybook Pinball** (`ca.senttech.games.flipper`):

- A pinball game with ten tables whose stories come from classic books: Treasure Island, Twenty
  Thousand Leagues Under the Seas, Around the World in Eighty Days, the Odyssey, the Nine Worlds
  (Norse myths after Snorri Sturluson, about 1220), The Thousand and One Nights (after Antoine
  Galland, 1704), The Jungle Book, Hansel & Gretel, Sleeping Beauty, and Theseus & the
  Minotaur. The shipped list comes from `src/games/flipper/tables/ready.ts` and `texts.ts`.
- Cartoon graphics with no blood or realistic injury observed in the shipped stories. The Odyssey
  depicts twelve axes and describes an arrow shot through them. Treasure Island has gun details
  on the ship. `[TO CONFIRM]` how the questionnaire treats these props and the stories’ peril.
- Reading: short texts in French or English.

**Gomme brûlée / Burnt Rubber** (`ca.senttech.games.gommebrulee`):

- A kart racing game. Cartoon slapstick only: karts bump, and the gadgets are cartoon objects —
  tyre, mattress, foam, umbrella, boxing glove, can, piano (`gadgets` in
  `src/games/degringolade/texts.ts`). Rivals' powers are cartoon tricks (a bison charges, a rival
  wants your gadget).
- No blood, no realistic injury, no weapons, no crude humour in the texts.
- `[TO CONFIRM]` the questionnaire's "violence" answers for cartoon slapstick racing; expected
  mild.

**Par les cornes / By the Horns** (`ca.senttech.games.parlescornes`):

- An animated downhill race on skis or a snowboard. Riders can bump into each other, fall and
  return to the course. No observed blood, weapons or realistic injury. The owner classifies the
  contact and falls using the IARC form shown in Console.
- Short instructions in French and English. The site promotes the game from age seven. Review the
  proposed 13+ Android audience against the actual intended audience before selecting age bands.

`[TO CONFIRM]` the rating the console computes for each app, and that it matches the audience declared in the Console.
