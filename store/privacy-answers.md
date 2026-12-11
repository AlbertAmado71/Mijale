# Privacy questionnaires

Answers for **App Store Connect → App Privacy** and **Google Play Console → Data safety**, based on what the app does as built. Review them before submitting; if you add analytics, ads or crash reporting later, these answers change.

## Apple: App Privacy ("nutrition label")

- **Do you or your third-party partners collect data from this app?** Yes
- **Is any data used to track users?** No (no ads, no data brokers, no cross-app tracking). The app does not need the App Tracking Transparency prompt.

| Data type | Collected | Linked to the user | Used for tracking | Purpose |
|---|---|---|---|---|
| Contact Info → Name | Yes | Yes | No | App Functionality |
| Contact Info → Email Address | Yes | Yes | No | App Functionality |
| Contact Info → Phone Number | Yes | Yes | No | App Functionality |
| Location → Precise Location | Yes (job posting location) | Yes | No | App Functionality |
| User Content → Other User Content (quotes, job postings, applications, customer details entered by the contractor) | Yes | Yes | No | App Functionality |
| Purchases → Purchase History | Yes (subscription status via RevenueCat) | Yes | No | App Functionality |
| Identifiers → User ID | Yes (account ID) | Yes | No | App Functionality |

Everything else (health, financial info, browsing history, contacts, photos, diagnostics, and so on): **Not collected**.

## Google Play: Data safety

- **Does your app collect or share any of the required user data types?** Yes
- **Is all of the user data collected by your app encrypted in transit?** Yes (HTTPS to Supabase, Anthropic and RevenueCat)
- **Do you provide a way for users to request that their data is deleted?** Yes: in the app (Perfil → Eliminar mi cuenta). Also give an email address for deletion requests from people who no longer have the app.
- **Data shared with third parties:** No. Service providers that process data on your behalf (Supabase, Anthropic, RevenueCat) don't count as sharing under Google's definition.

| Category → type | Collected | Optional? | Purposes |
|---|---|---|---|
| Personal info → Name | Yes | Required | App functionality, Account management |
| Personal info → Email address | Yes | Required | App functionality, Account management |
| Personal info → Phone number | Yes | Optional | App functionality |
| Personal info → User IDs | Yes | Required | App functionality, Account management |
| Location → Approximate location | Yes | Optional | App functionality |
| Location → Precise location | Yes | Optional | App functionality |
| Financial info → Purchase history | Yes | Optional | App functionality |
| Messages → Other in-app messages (applications to jobs) | Yes | Optional | App functionality |
| App activity → Other user-generated content (quotes, job postings) | Yes | Optional | App functionality |

Processed ephemerally: none. All of the data above is stored until the user deletes their account.

## Google Play: other declarations

- **Ads:** No ads.
- **Target audience:** 18 and over (work and hiring app).
- **Government app / Financial features / Health:** No.
- **News app:** No.
- **Account deletion URL** (required in the Data safety form): use a page that explains how to delete the account. The privacy policy covers it under "Keeping and deleting your data", so its URL works: https://github.com/AlbertAmado71/Mijale/blob/main/PRIVACY.md
