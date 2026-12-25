import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';
import { backend } from '../lib/backend';
import { config } from '../lib/config';
import { planChange } from '../lib/planChange';
import { TRIAL_DAYS } from '../lib/theme';
import { useApp } from './AppContext';

export interface Plan {
  id: string;
  /** 'plus' = Contractor Plus (photo estimates, satellite measurements). */
  tier: 'pro' | 'plus';
  period: 'monthly' | 'yearly';
  price: string;
  /** RevenueCat package; absent in demo mode. */
  pkg?: PurchasesPackage;
}

interface SubState {
  /** True while the free trial is running or a subscription is active. */
  hasAccess: boolean;
  isPro: boolean;
  /** Contractor Plus features unlocked (contractors: during the trial or with Plus). */
  hasPlus: boolean;
  /** Paying for Contractor Plus. */
  isPlus: boolean;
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
  worker: { monthly: '$7.99', yearly: '$69.99' },
  plus: { monthly: '$29.99', yearly: '$249.99' },
};
/** RevenueCat offering with the Contractor Plus packages, and its entitlement. */
const PLUS_OFFERING = 'contractor_plus';
const PLUS_ENTITLEMENT = 'mijale_plus';

const rcEnabled = !!config.revenueCatKey && Platform.OS !== 'web';
let rcConfigured = false;

function plusActive(info: CustomerInfo | null) {
  return !!info?.entitlements.active[PLUS_ENTITLEMENT];
}
/** Plus includes everything in the regular plan. */
function entitlementActive(info: CustomerInfo | null) {
  return !!info?.entitlements.active[config.entitlementId] || plusActive(info);
}

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const { t, userId, profile, refreshProfile } = useApp();
  const [rcPro, setRcPro] = useState(false);
  const [rcPlus, setRcPlus] = useState(false);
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
          Purchases.addCustomerInfoUpdateListener((info) => {
            setRcPro(entitlementActive(info));
            setRcPlus(plusActive(info));
          });
        } else {
          await Purchases.logIn(userId);
        }
        const info = await Purchases.getCustomerInfo();
        if (!cancelled) {
          setRcPro(entitlementActive(info));
          setRcPlus(plusActive(info));
        }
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
      const out: Plan[] = [
        { id: 'demo-monthly', tier: 'pro', period: 'monthly', price: p.monthly },
        { id: 'demo-yearly', tier: 'pro', period: 'yearly', price: p.yearly },
      ];
      if (role === 'contractor' && config.plusPlansEnabled) {
        out.push(
          { id: 'demo-plus-monthly', tier: 'plus', period: 'monthly', price: DEMO_PRICES.plus.monthly },
          { id: 'demo-plus-yearly', tier: 'plus', period: 'yearly', price: DEMO_PRICES.plus.yearly },
        );
      }
      setPlans(out);
      return;
    }
    setLoadingPlans(true);
    Purchases.getOfferings()
      .then((o) => {
        const out: Plan[] = [];
        const add = (tier: Plan['tier'], pkgs: PurchasesPackage[]) => {
          const m = pkgs.find((p) => p.packageType === 'MONTHLY');
          const y = pkgs.find((p) => p.packageType === 'ANNUAL');
          if (m) out.push({ id: `${tier}:${m.identifier}`, tier, period: 'monthly', price: m.product.priceString, pkg: m });
          if (y) out.push({ id: `${tier}:${y.identifier}`, tier, period: 'yearly', price: y.product.priceString, pkg: y });
        };
        add('pro', (o.all[role] ?? o.current)?.availablePackages ?? []);
        if (role === 'contractor' && config.plusPlansEnabled) add('plus', o.all[PLUS_OFFERING]?.availablePackages ?? []);
        setPlans(out);
      })
      .catch((e) => console.warn('RevenueCat offerings failed', e))
      .finally(() => setLoadingPlans(false));
  }, [profile?.role, profile]);

  const trialMs = profile ? Date.parse(profile.trial_ends_at) - now : 0;
  const trialDaysLeft = Math.min(TRIAL_DAYS, Math.max(0, Math.ceil(trialMs / 86400_000)));
  const serverPro = !!profile?.pro_until && Date.parse(profile.pro_until) > now;
  const serverPlus = !!profile?.plus_until && Date.parse(profile.plus_until) > now;
  const isPlus = rcPlus || serverPlus;
  const isPro = rcPro || serverPro || isPlus;
  const hasAccess = isPro || trialMs > 0;
  const hasPlus = profile?.role === 'contractor' && (isPlus || trialMs > 0);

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
        await backend.demoGrantPro(userId, plan.period === 'yearly' ? 365 : 30, plan.tier === 'plus');
        await refreshProfile();
        return true;
      }
      try {
        // Fresh data, not the cache: the current plan may have been bought on another phone.
        await Purchases.invalidateCustomerInfoCache();
        const current = await Purchases.getCustomerInfo();
        const change = planChange(current.subscriptionsByProductIdentifier, Platform.OS, plan.pkg.product.identifier);
        if (change.otherStore) {
          throw new Error(
            change.otherStore === 'PLAY_STORE'
              ? t.planInGoogle
              : change.otherStore === 'APP_STORE' || change.otherStore === 'MAC_APP_STORE'
                ? t.planInApple
                : t.planElsewhere,
          );
        }
        // Google Play: the new plan starts now at full price and the unused time of the old one is added to it.
        const { customerInfo } = await Purchases.purchasePackage(
          plan.pkg,
          null,
          change.replace
            ? {
                oldProductIdentifier: change.replace,
                replacementMode: Purchases.STORE_REPLACEMENT_MODE.CHARGE_FULL_PRICE,
              }
            : null,
        );
        const ok = plan.tier === 'plus' ? plusActive(customerInfo) : entitlementActive(customerInfo);
        setRcPro(entitlementActive(customerInfo));
        setRcPlus(plusActive(customerInfo));
        // The webhook updates the server; refresh so server-side checks agree soon.
        setTimeout(() => void refreshProfile(), 3000);
        return ok;
      } catch (e) {
        if ((e as { userCancelled?: boolean }).userCancelled) return false;
        throw e;
      }
    },
    [t, userId, refreshProfile],
  );

  const restore = useCallback(async () => {
    if (!rcEnabled) {
      await refreshProfile();
      return serverPro;
    }
    const info = await Purchases.restorePurchases();
    const ok = entitlementActive(info);
    setRcPro(ok);
    setRcPlus(plusActive(info));
    return ok;
  }, [refreshProfile, serverPro]);

  const manage = useCallback(async () => {
    if (rcEnabled) await Purchases.showManageSubscriptions();
  }, []);

  const value = useMemo(
    () => ({ hasAccess, isPro, hasPlus, isPlus, trialDaysLeft, plans, loadingPlans, purchase, restore, manage }),
    [hasAccess, isPro, hasPlus, isPlus, trialDaysLeft, plans, loadingPlans, purchase, restore, manage],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSubscription() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSubscription must be used inside SubscriptionProvider');
  return v;
}
