// Pure helpers for the RevenueCat webhook (tested in access.test.ts; run with `npm test`).

export interface RcEvent {
  type: string;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[] | null;
  /** TRANSFER events name the users here and have no app_user_id. */
  transferred_from?: string[] | null;
  transferred_to?: string[] | null;
}

interface Dates {
  /** null = never expires. */
  expires_date: string | null;
  grace_period_expires_date?: string | null;
}
/** The parts of RevenueCat's GET /v1/subscribers response that decide access. */
export interface RcSubscriber {
  entitlements?: Record<string, Dates>;
  subscriptions?: Record<string, Dates>;
}

const FOREVER = '9999-12-31T00:00:00.000Z';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Our user ids (Supabase UUIDs) mentioned in an event, without duplicates. */
export function eventUserIds(event: RcEvent): string[] {
  const all = [
    event.app_user_id,
    event.original_app_user_id,
    ...(event.aliases ?? []),
    ...(event.transferred_from ?? []),
    ...(event.transferred_to ?? []),
  ];
  return [...new Set(all.filter((x): x is string => !!x && UUID.test(x)))];
}

/** When access ends, or null if it already ended. A billing grace period extends it. */
function activeUntil(d: Dates | undefined, now: number): string | null {
  if (!d) return null;
  if (d.expires_date === null) return FOREVER;
  const end = Math.max(Date.parse(d.expires_date), Date.parse(d.grace_period_expires_date ?? '') || 0);
  return end > now ? new Date(end).toISOString() : null;
}

const latest = (dates: (string | null)[]) =>
  dates.reduce((a, b) => (b && (!a || Date.parse(b) > Date.parse(a)) ? b : a), null);

/**
 * Access from everything the customer owns now, not from one event. An old Pro plan ending after an
 * upgrade therefore leaves Plus alone, and a scheduled downgrade keeps Plus until it really ends.
 */
export function accessFrom(sub: RcSubscriber, now = Date.now()) {
  const plusSubs = Object.entries(sub.subscriptions ?? {})
    .filter(([id]) => id.startsWith('mijale_plus'))
    .map(([, d]) => activeUntil(d, now));
  const plus_until = latest([activeUntil(sub.entitlements?.mijale_plus, now), ...plusSubs]);
  // Plus includes the regular plan.
  const pro_until = latest([activeUntil(sub.entitlements?.mijale_pro, now), plus_until]);
  return { pro_until, plus_until };
}
