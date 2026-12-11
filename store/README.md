# Publishing MiJale to the App Store and Google Play

Everything the stores ask for is in this folder:

| File | What it is |
|---|---|
| `listing.md` | Name, subtitle, descriptions and keywords in Latin American Spanish and English (limits checked by `check_limits.py`) |
| `privacy-answers.md` | Answers for Apple's App Privacy form and Google's Data safety form |
| `screenshots/ios/{es,en}/` | 6 iPhone screenshots per language, 1290 × 2796 (6.9" display, the size Apple requires) |
| `screenshots/android/{es,en}/` | 6 phone screenshots per language, 1080 × 1920 |
| `google-play/feature-graphic-{es,en}.png` | Google Play feature graphic, 1024 × 500 |
| `google-play/icon-512.png` | Google Play high-res icon, 512 × 512 |
| `../PRIVACY.md` | Privacy policy (a draft: fill in the bracketed details) |

## 1. Accounts you need

| Account | Cost | Notes |
|---|---|---|
| Apple Developer Program | $99/year | developer.apple.com/programs. An individual account shows your name as the seller; a company account needs a D-U-N-S number. |
| Google Play Console | $25 once | play.google.com/console. New personal accounts must run a closed test with at least 12 testers for 14 days before going to production. |
| Expo (EAS) | Free tier is enough to start | expo.dev. Builds and signs the apps in the cloud, so you don't need a Mac or Android Studio. |
| Supabase, RevenueCat, Anthropic | See the main README | The production build refuses to start in demo mode, so these must be set up first. |

## 2. Set up the backend first

Follow steps 1 to 3 of the main `README.md` (Supabase, translation, RevenueCat). Then run both database migrations, including `20261211010000_delete_account.sql`, which adds in-app account deletion. Apple and Google both require that.

## 3. Connect the project to Expo

```bash
npm install -g eas-cli
eas login
eas init                      # creates the Expo project and writes its ID into app.json
```

Store the production settings on Expo (they are compiled into the app; none of them is secret):

```bash
eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value https://YOUR-PROJECT.supabase.co
eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value YOUR-ANON-KEY
eas env:create --environment production --name EXPO_PUBLIC_REVENUECAT_IOS_KEY --value appl_...
eas env:create --environment production --name EXPO_PUBLIC_REVENUECAT_ANDROID_KEY --value goog_...
eas env:create --environment production --name EXPO_PUBLIC_SUPPORT_EMAIL --value you@example.com
```

`EXPO_PUBLIC_APP_ENV=production` is already set by the `production` profile in `eas.json`. With it, a build that is missing the Supabase settings shows an error screen instead of running in demo mode with simulated purchases.

## 4. Test build (optional but recommended)

```bash
eas build --profile preview --platform android    # an .apk you can install on any Android phone
eas build --profile preview --platform ios        # needs your iPhone registered: eas device:create
```

## 5. Store builds

```bash
eas build --profile production --platform all
```

- **iOS:** EAS asks you to sign in with your Apple ID and creates the certificates and provisioning profile for you. The result is an `.ipa`.
- **Android:** EAS generates and keeps the upload keystore for you. The result is an `.aab` (the format Google Play requires).
- Version numbers go up automatically with each build (`autoIncrement` in `eas.json`). Change the visible version (`1.0.0`) in `app.json`.

## 6. Create the store entries

**App Store Connect** (appstoreconnect.apple.com → Apps → +):
1. Platform iOS; name `MiJale: Cotizaciones y Trabajo`; primary language Spanish (Mexico); bundle ID `com.mijale.app`; SKU `mijale`.
2. Add an English (U.S.) localization. Paste the text from `listing.md` and upload the screenshots from `screenshots/ios/`.
3. **Subscriptions:** create one subscription group (e.g. "MiJale Pro") with the four products from the main README. Give each a display name and description in both languages, set the prices, and upload a screenshot of the paywall (`screenshots/ios/es/6-paywall.png` works) for review.
4. **App Privacy:** answer with `privacy-answers.md`. Privacy policy URL: see `listing.md`.
5. **Age rating:** see `listing.md`.

**Google Play Console** (Create app):
1. App name `MiJale: Cotizaciones y Trabajo`; default language Spanish (Latin America) – es-419; App; Free.
2. Store listing: paste from `listing.md`; upload `google-play/icon-512.png`, the feature graphic and `screenshots/android/`. Add an English (United States) translation.
3. **Monetize → Subscriptions:** create the four subscriptions with matching product IDs.
4. **App content:** privacy policy, ads (none), Data safety (`privacy-answers.md`), target audience (18+), content rating questionnaire.
5. Create a service account so EAS can upload builds: Play Console → Setup → API access. Save the JSON key as `google-service-account.json` in the project root. It is listed in `.gitignore`; never commit it.

## 7. Submit

```bash
eas submit --platform ios --latest        # uploads to App Store Connect / TestFlight
eas submit --platform android --latest    # uploads to the Play "internal" track as a draft
```

The first Android upload sometimes has to be done by hand: download the `.aab` from expo.dev and drag it into Play Console → Testing → Internal testing. After that, `eas submit` works.

Then, in each console, pick the build, fill in the review notes below, and send it for review.

## 8. Notes for App Review

Reviewers must be able to sign in and reach every feature. Before submitting, create **two test accounts** in the production app (one contractor, one worker) and give them a year of access so the trial doesn't run out during review. Run this in the Supabase SQL editor:

```sql
update public.profiles set pro_until = now() + interval '1 year'
where email in ('review.contractor@yourdomain.com', 'review.worker@yourdomain.com');
```

Paste into "Notes for review" (both stores):

> MiJale is for Spanish-speaking contractors and workers in the US. Contractor test account: review.contractor@… / password … : create a quote under "Cotizaciones" (use the Profile tab to switch the app to English); the quote is translated automatically and can be shared as a PDF. Under "Mis vacantes" you can post a job. Worker test account: review.worker@… / password … : the "Trabajos" tab searches jobs by location. New accounts get a 14-day free trial with no payment; after that the app offers monthly and yearly auto-renewing subscriptions (separate plans for contractors and workers). Accounts can be deleted in Profile → "Eliminar mi cuenta".

## Things that often get apps rejected, already handled

- In-app account deletion (Perfil → Eliminar mi cuenta).
- Terms of Use and Privacy Policy links on the subscription screen and the profile.
- Subscription price, period and auto-renewal stated on the paywall and in the description.
- Restore purchases button.
- Location permission explained in both languages, and only asked for when the user taps "use my location".
- iOS privacy manifest declared in `app.json`. Unneeded Android permissions removed.
- A release build can't fall back to demo mode with simulated purchases.
