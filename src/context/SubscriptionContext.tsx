import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';
import { backend } from '../lib/backend';
import { config } from '../lib/config';
import { TRIAL_DAYS } from '../lib/theme';
import { useApp } from './AppContext';

export interface Plan {
  id: string;
  period: 'monthly' | 'yearly';
  price: string;
  /** RevenueCat package; absent in demo mode. */
  pkg?: PurchasesPackage;
}

interface SubState {
  /** True while the free trial is running or a subscription is active. */
  hasAccess: boolean;
  isPro: boolean;
  trialDaysLeft: number;
  plans: Plan[];
  loadingPlans: boolean;
  purchase(plan: Plan): Promise<boolean>;
  restore(): Promise<boolean>;
  manage(): Promise<void>;
}

const Ctx = createContext<SubState | null>(null);

/** Demo-mode prices shown when RevenueCat is not configured. */
const DEMO_PRICES = {
  contractor: { monthly: '$19.99', yearly: '$179.99' },
  worker: { monthly: '$4.99', yearly: '$39.99' },
};

const rcEnabled = !!config.revenueCatKey && Platform.OS !== 'web';
let rcConfigured = false;

function entitlementActive(info: CustomerInfo | null) {
  return !!info?.entitlements.active[config.entitlementId];
}

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const { userId, profile, refreshProfile } = useApp();
  const [rcPro, setRcPro] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [tick, setTick] = useState(0);

  // Re-evaluate trial expiry periodically while the app is open.
  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), 60_000);
    return () => clearInterval(id);
  }, []);
  void tick;
  const now = Date.now();

  // Configure RevenueCat and tie purchases to our user id, so the server webhook can
  // update profiles.pro_until for the right account.
  useEffect(() => {
    if (!rcEnabled || !userId) return;
    let cancelled = false;
    (async () => {
      try {
        if (!rcConfigured) {
          Purchases.configure({ apiKey: config.revenueCatKey, appUserID: userId });
          rcConfigured = true;
          Purchases.addCustomerInfoUpdateListener((info) => setRcPro(entitlementActive(info)));
        } else {
          await Purchases.logIn(userId);
        }
        const info = await Purchases.getCustomerInfo();
        if (!cancelled) setRcPro(entitlementActive(info));
      } catch (e) {
        console.warn('RevenueCat init failed', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Load the plans for this user's role (separate offerings for contractors and workers).
  useEffect(() => {
    if (!profile) return;
    const role = profile.role;
    if (!rcEnabled) {
      const p = DEMO_PRICES[role];
      setPlans([
        { id: 'demo-monthly', period: 'monthly', price: p.monthly },
        { id: 'demo-yearly', period: 'yearly', price: p.yearly },
      ]);
      return;
    }
    setLoadingPlans(true);
    Purchases.getOfferings()
      .then((o) => {
        const offering = o.all[role] ?? o.current;
        const pkgs = offering?.availablePackages ?? [];
        const out: Plan[] = [];
        const m = pkgs.find((p) => p.packageType === 'MONTHLY');
        const y = pkgs.find((p) => p.packageType === 'ANNUAL');
        if (m) out.push({ id: m.identifier, period: 'monthly', price: m.product.priceString, pkg: m });
        if (y) out.push({ id: y.identifier, period: 'yearly', price: y.product.priceString, pkg: y });
        setPlans(out);
      })
      .catch((e) => console.warn('RevenueCat offerings failed', e))
      .finally(() => setLoadingPlans(false));
  }, [profile?.role, profile]);

  const trialMs = profile ? Date.parse(profile.trial_ends_at) - now : 0;
  const trialDaysLeft = Math.min(TRIAL_DAYS, Math.max(0, Math.ceil(trialMs / 86400_000)));
  const serverPro = !!profile?.pro_until && Date.parse(profile.pro_until) > now;
  const isPro = rcPro || serverPro;
  const hasAccess = isPro || trialMs > 0;

  const purchase = useCallback(
    async (plan: Plan) => {
      if (!userId) return false;
      if (!plan.pkg) {
        // No store products (RevenueCat not set up): only demo mode may simulate a purchase.
        if (!backend.demoGrantPro) {
          throw new Error(
            'Las suscripciones aún no están disponibles. / Subscriptions are not available yet.',
          );
        }
        await backend.demoGrantPro(userId, plan.period === 'yearly' ? 365 : 30);
        await refreshProfile();
        return true;
      }
      try {
        const { customerInfo } = await Purchases.purchasePackage(plan.pkg);
        const ok = entitlementActive(customerInfo);
        setRcPro(ok);
        // The webhook updates the server; refresh so server-side checks agree soon.
        setTimeout(() => void refreshProfile(), 3000);
        return ok;
      } catch (e) {
        if ((e as { userCancelled?: boolean }).userCancelled) return false;
        throw e;
      }
    },
    [userId, refreshProfile],
  );

  const restore = useCallback(async () => {
    if (!rcEnabled) {
      await refreshProfile();
      return serverPro;
    }
    const info = await Purchases.restorePurchases();
    const ok = entitlementActive(info);
    setRcPro(ok);
    return ok;
  }, [refreshProfile, serverPro]);

  const manage = useCallback(async () => {
    if (rcEnabled) await Purchases.showManageSubscriptions();
  }, []);

  const value = useMemo(
    () => ({ hasAccess, isPro, trialDaysLeft, plans, loadingPlans, purchase, restore, manage }),
    [hasAccess, isPro, trialDaysLeft, plans, loadingPlans, purchase, restore, manage],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSubscription() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSubscription must be used inside SubscriptionProvider');
  return v;
}
