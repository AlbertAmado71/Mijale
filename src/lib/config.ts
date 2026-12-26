import { Platform } from 'react-native';

// Expo only fills in EXPO_PUBLIC_ values written out in full as process.env.EXPO_PUBLIC_NAME.
// Shortening it (const env = process.env) leaves them empty in store builds, which then run in demo mode.
export const config = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  revenueCatKey:
    Platform.OS === 'ios'
      ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? ''
      : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '',
  /** RevenueCat entitlement identifier that unlocks the app. */
  entitlementId: process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT ?? 'mijale_pro',
  /** 'production' in store builds (set in eas.json). */
  appEnv: process.env.EXPO_PUBLIC_APP_ENV ?? 'development',
  privacyUrl:
    process.env.EXPO_PUBLIC_PRIVACY_URL ?? 'https://github.com/AlbertAmado71/Mijale/blob/main/PRIVACY.md',
  /** Our terms (zero tolerance for objectionable content; also incorporates Apple's standard EULA). */
  termsUrl:
    process.env.EXPO_PUBLIC_TERMS_URL ?? 'https://github.com/AlbertAmado71/Mijale/blob/main/TERMS.md',
  supportEmail: process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? 'armandocmata@gmail.com',
  /** Web page where customers view and approve a quote (docs/q, served by GitHub Pages). */
  quoteLinkBase: process.env.EXPO_PUBLIC_QUOTE_LINK_BASE ?? 'https://mijaleapp.com/q/',
  /**
   * "Measure from the air" with public state aerial photos (src/lib/measure.ts lists the states).
   * Before releasing a build with this on, deploy the measure-property function and test an address in every state.
   */
  measureEnabled: true,
  /**
   * Selling Contractor Plus. Before releasing a build with this on, finish the store setup in README.md
   * ("Contractor Plus") and test an upgrade on a real iPhone and Android phone.
   */
  plusPlansEnabled: true,
};

/** Without Supabase credentials the app runs fully on-device (demo mode). */
export const isDemoMode = !config.supabaseUrl || !config.supabaseAnonKey;

/**
 * A store build must never fall back to demo mode (fake accounts and simulated purchases).
 * When this is true the app shows a configuration error instead of running.
 */
export const isMisconfiguredRelease = config.appEnv === 'production' && isDemoMode;
