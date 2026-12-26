/** The parts of a RevenueCat subscription needed to change plans. */
interface OwnedSubscription {
  productIdentifier: string;
  store: string;
  isActive: boolean;
  willRenew: boolean;
  expiresDate: string | null;
}

/**
 * Decides how to buy a plan without paying twice.
 * - replace: Google Play subscription the new one must replace. Google keeps both unless told; Apple
 *   replaces plans of the same subscription group by itself.
 * - otherStore: a plan that still renews in another store. This phone can't replace it.
 */
export function planChange(
  owned: Record<string, OwnedSubscription>,
  os: string,
  newProductId: string,
): { replace?: string; otherStore?: string } {
  const here = os === 'android' ? ['PLAY_STORE'] : ['APP_STORE', 'MAC_APP_STORE'];
  const active = Object.values(owned).filter((x) => x.isActive && x.store !== 'PROMOTIONAL');
  const other = active.find((x) => !here.includes(x.store) && x.willRenew);
  if (other) return { otherStore: other.store };
  if (os !== 'android') return {};
  const end = (x: OwnedSubscription) => (x.expiresDate ? Date.parse(x.expiresDate) : Infinity);
  const old = active
    .filter((x) => here.includes(x.store) && x.productIdentifier !== newProductId)
    .sort((a, b) => Number(b.willRenew) - Number(a.willRenew) || end(b) - end(a))[0];
  return old ? { replace: old.productIdentifier } : {};
}
