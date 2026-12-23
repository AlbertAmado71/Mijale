import { Platform } from 'react-native';

const env = process.env;

export const config = {
  supabaseUrl: env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  revenueCatKey:
    Platform.OS === 'ios'
      ? env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? ''
      : env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '',
  /** RevenueCat entitlement identifier that unlocks the app. */
  entitlementId: env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT ?? 'mijale_pro',
  /** 'production' in store builds (set in eas.json). */
  appEnv: env.EXPO_PUBLIC_APP_ENV ?? 'development',
  privacyUrl:
    env.EXPO_PUBLIC_PRIVACY_URL ?? 'https://github.com/AlbertAmado71/Mijale/blob/main/PRIVACY.md',
  /** Our terms (zero tolerance for objectionable content; also incorporates Apple's standard EULA). */
  termsUrl:
    env.EXPO_PUBLIC_TERMS_URL ?? 'https://github.com/AlbertAmado71/Mijale/blob/main/TERMS.md',
  supportEmail: env.EXPO_PUBLIC_SUPPORT_EMAIL ?? 'armandocmata@gmail.com',
  /** Web page where customers view and approve a quote (docs/q, served by GitHub Pages). */
  quoteLinkBase: env.EXPO_PUBLIC_QUOTE_LINK_BASE ?? 'https://mijaleapp.com/q/',
  /** "Measure by satellite". Off until the map imagery's terms of use are cleared for tracing. */
  satelliteEnabled: false,
  /**
   * Selling Contractor Plus. Off until Android upgrades replace the old plan (no double billing) and the
   * RevenueCat webhook handles an old Pro plan ending after an upgrade. Trial users still get Plus features.
   */
  plusPlansEnabled: false,
};

/** Without Supabase credentials the app runs fully on-device (demo mode). */
export const isDemoMode = !config.supabaseUrl || !config.supabaseAnonKey;

/**
 * A store build must never fall back to demo mode (fake accounts and simulated purchases).
 * When this is true the app shows a configuration error instead of running.
 */
export const isMisconfiguredRelease = config.appEnv === 'production' && isDemoMode;
