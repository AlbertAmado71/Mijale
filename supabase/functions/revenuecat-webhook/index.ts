// Supabase Edge Function: keeps profiles.pro_until in sync with RevenueCat.
// In RevenueCat: Project settings → Integrations → Webhooks
//   URL:    https://<project>.supabase.co/functions/v1/revenuecat-webhook
//   Header: Authorization: Bearer <REVENUECAT_WEBHOOK_SECRET>
// Deploy with:  supabase functions deploy revenuecat-webhook --no-verify-jwt
// Secrets:      supabase secrets set REVENUECAT_WEBHOOK_SECRET=...
// The app logs users into RevenueCat with their Supabase user id, so app_user_id = profiles.id.
import { createClient } from 'npm:@supabase/supabase-js@2';

const GRANTING = new Set([
  'INITIAL_PURCHASE',
  'RENEWAL',
  'UNCANCELLATION',
  'PRODUCT_CHANGE',
  'NON_RENEWING_PURCHASE',
  'SUBSCRIPTION_EXTENDED',
  'TEMPORARY_ENTITLEMENT_GRANT',
]);
// CANCELLATION keeps access until expiration, so it is handled the same as a grant (uses expiration).
const REVOKING = new Set(['EXPIRATION']);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  const secret = Deno.env.get('REVENUECAT_WEBHOOK_SECRET');
  if (!secret || req.headers.get('Authorization') !== `Bearer ${secret}`) {
    return new Response('unauthorized', { status: 401 });
  }

  const { event } = (await req.json()) as {
    event?: {
      type: string;
      app_user_id: string;
      original_app_user_id?: string;
      aliases?: string[];
      expiration_at_ms?: number | null;
    };
  };
  if (!event) return new Response('no event', { status: 400 });

  const ids = [event.app_user_id, event.original_app_user_id, ...(event.aliases ?? [])].filter(
    (x): x is string => !!x && UUID.test(x),
  );
  if (ids.length === 0) return new Response('ignored (anonymous user)', { status: 200 });

  let proUntil: string | null | undefined;
  if (GRANTING.has(event.type) || event.type === 'CANCELLATION') {
    proUntil = event.expiration_at_ms ? new Date(event.expiration_at_ms).toISOString() : '9999-12-31T00:00:00Z';
  } else if (REVOKING.has(event.type)) {
    proUntil = null;
  } else {
    return new Response('ignored', { status: 200 });
  }

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { error } = await admin.from('profiles').update({ pro_until: proUntil }).in('id', ids);
  if (error) {
    console.error(error);
    return new Response('db error', { status: 500 });
  }
  return new Response('ok', { status: 200 });
});
