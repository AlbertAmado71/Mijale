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
  entitlementId: env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT ?? 'pro',
};

/** Without Supabase credentials the app runs fully on-device (demo mode). */
export const isDemoMode = !config.supabaseUrl || !config.supabaseAnonKey;
