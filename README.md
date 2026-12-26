# MiJale

Mobile app (iOS + Android) for Hispanic contractors and workers.

- **Contractors** write professional quotes/estimates in their own language. MiJale translates them automatically (Spanish ⇄ English) and makes a PDF to send to the customer, either in the customer's language only or bilingual.
- **Contractors** post job openings. Each posting is translated automatically so every worker can read it.
- **Workers** search for jobs near them (their location, or a city/ZIP, within 10–100 miles, by trade) and apply. Their message is translated for the contractor.
- **Subscription:** everyone gets a **14-day free trial with no card**. After that, a subscription is needed to create quotes, post jobs, apply, and see contractors' phone numbers. Contractors and workers have separate plans with different prices.

Built with Expo SDK 58 (React Native, TypeScript, Expo Router), Supabase (auth, Postgres, edge functions), Claude for translation, and RevenueCat for App Store and Google Play subscriptions.

## Try it now (demo mode)

With no backend configured, the app runs fully **on the device**: accounts and data are stored on the phone, a few sample jobs are pre-loaded, purchases are simulated, and translation uses a small built-in word list. The real AI translation only runs once the backend is connected.

```bash
npm install
npx expo start            # press i (iOS simulator) / a (Android emulator) / scan the QR code
```

> Real store purchases need a development build, not Expo Go: `npx eas-cli@latest build --profile development`.

## Production setup

### 1. Supabase (accounts, data, access rules)

1. Create a project at supabase.com.
2. Apply the schema: `supabase link --project-ref <ref>` then `supabase db push` (or paste `supabase/migrations/*.sql` into the SQL editor).
   It creates the tables with row-level security. The free trial and the subscription are **checked in the database**, so they can't be bypassed by modifying the app:
   - a profile and its 14-day trial are created automatically on sign-up;
   - creating quotes and job postings (contractors) and applying to jobs (workers) needs an active trial or subscription;
   - a job's contact phone is only returned to users with access;
   - users can't edit their own `role`, `trial_ends_at` or `pro_until`.
3. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

### 2. Automatic translation (Claude)

```bash
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
supabase functions deploy translate
```

`supabase/functions/translate` translates every text in a quote or job posting in a single request to `claude-opus-5-5`, with instructions specific to construction terms (e.g. *tablaroca* → drywall, *anticipo* → deposit). Spanish output is neutral Latin American Spanish, without regional slang, so Hispanics from any country understand it. It keeps numbers, prices, names and addresses unchanged. It only serves signed-in users with an active trial or subscription. If the service can't be reached, the app falls back to the built-in word list so the contractor isn't blocked. The contractor can always edit the translation before saving.

### 3. Subscriptions (RevenueCat → App Store / Google Play)

1. In App Store Connect and Google Play Console, create auto-renewing subscriptions, e.g.
   - `contractor_monthly`, `contractor_yearly`
   - `worker_monthly`, `worker_yearly`
2. In RevenueCat:
   - add both apps (bundle ID / package `com.mijale.app`);
   - create the entitlement **`mijale_pro`** and attach all 4 products;
   - create two **offerings** named **`contractor`** and **`worker`**, each with a Monthly and an Annual package. The app shows the offering that matches the user's role.
3. Put the public SDK keys into `.env` (`EXPO_PUBLIC_REVENUECAT_IOS_KEY`, `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`).
4. Server sync: deploy the webhook and point RevenueCat at it.
   ```bash
   supabase secrets set REVENUECAT_WEBHOOK_SECRET=<random string>
   supabase secrets set REVENUECAT_SECRET_API_KEY=<RevenueCat secret API key, version V1>
   supabase functions deploy revenuecat-webhook --no-verify-jwt
   ```
   In RevenueCat → Integrations → Webhooks, use the URL `https://<project>.supabase.co/functions/v1/revenuecat-webhook` and set the Authorization header to `Bearer <same random string>`. The app signs users into RevenueCat with their Supabase user id, so the webhook updates `profiles.pro_until` for the right account.

#### Contractor Plus

Before setting `plusPlansEnabled` to `true` in `src/lib/config.ts`:

1. **App Store Connect:** put the Plus products in the **same subscription group** as the contractor plans, on a **higher level**. In a different group, Apple would bill both plans.
2. **Google Play Console:** create the Plus subscriptions. The app replaces the old plan when someone upgrades.
3. **RevenueCat:** product ids start with `mijale_plus`; attach them to the entitlements `mijale_pro` and `mijale_plus`, and add them to an offering named `contractor_plus` (Monthly and Annual).
4. **Supabase:** run the `contractor_plus` migration, set `REVENUECAT_SECRET_API_KEY`, then deploy `revenuecat-webhook`. Without the key, no purchase reaches the database.
5. Test an upgrade from Pro to Plus on both stores with test accounts: one active subscription afterwards, and Plus still on after the old plan's end date.

**Measure from the air** uses public state aerial photos and the U.S. Census address lookup, with no keys. Before releasing it:

1. Deploy the function: `supabase functions deploy measure-property`.
2. Test one real address in every state in `supabase/functions/measure-property/providers.ts`. Check that the photo opens, is sharp, and that a known length measures correctly. Remove any state that fails there and in `src/lib/measure.ts`.

The free trial is managed by the app and the database (14 days from sign-up, no card), not by the stores. Don't also add a store introductory free trial, or users would get two trials.

### 4. Build and publish

Follow **`store/README.md`**. It covers the developer accounts, EAS builds, the store listings (Latin American Spanish and English), screenshots, privacy forms and notes for App Review. All the store assets are in `store/`.

The app icon (an illustrated framing hammer) is in `assets/`. Its source drawing is `assets/source/hammer-icon.svg`, and `assets/source/make_icons.py` writes an SVG for each icon size.

## Project layout

```
src/app/                 screens (Expo Router)
  (auth)/welcome.tsx     language + role (contractor / worker)
  (auth)/sign-in.tsx     sign up / sign in
  (tabs)/quotes.tsx      contractor's quotes
  (tabs)/jobs.tsx        worker: search jobs by area · contractor: my postings
  (tabs)/profile.tsx     profile, language, subscription
  quote/new.tsx          quote builder with automatic translation
  quote/[id].tsx         quote detail, PDF share, status
  job/new.tsx            post a job opening
  job/[id].tsx           job detail, apply / applicants
  paywall.tsx            subscription screen
src/context/             session/profile/language, subscription & trial state
src/lib/backend.ts       data layer (Supabase or on-device demo)
src/lib/quote.ts         totals and PDF generation
src/lib/geo.ts           location, geocoding, distance
src/lib/i18n.ts          all UI text in Spanish and English
supabase/migrations/     database schema and access rules
supabase/functions/      translate (Claude), revenuecat-webhook
```

## Scripts

```bash
npm run typecheck
npx expo start
```
