// Supabase Edge Function: keeps profiles.pro_until (and plus_until for Contractor Plus) in sync with RevenueCat.
// Every event is only a signal: we then ask RevenueCat what the customer owns now and store that, so the
// order of events, repeats and plan changes can't leave the wrong access behind (see access.ts).
// In RevenueCat: Project settings → Integrations → Webhooks
//   URL:    https://<project>.supabase.co/functions/v1/revenuecat-webhook
//   Header: Authorization: Bearer <REVENUECAT_WEBHOOK_SECRET>
// Deploy with:  supabase functions deploy revenuecat-webhook --no-verify-jwt
// Secrets:      supabase secrets set REVENUECAT_WEBHOOK_SECRET=... REVENUECAT_SECRET_API_KEY=sk_...
//               (the second is a RevenueCat *secret* API key, version V1; never put it in the app)
// The app logs users into RevenueCat with their Supabase user id, so app_user_id = profiles.id.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { accessFrom, eventUserIds, type RcEvent, type RcSubscriber } from './access.ts';

async function fetchSubscriber(id: string, key: string): Promise<RcSubscriber> {
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`RevenueCat answered ${res.status}`);
  const { subscriber } = (await res.json()) as { subscriber?: RcSubscriber };
  if (!subscriber) throw new Error('RevenueCat answered without a subscriber');
  return subscriber;
}

Deno.serve(async (req) => {
  const secret = Deno.env.get('REVENUECAT_WEBHOOK_SECRET');
  if (!secret || req.headers.get('Authorization') !== `Bearer ${secret}`) {
    return new Response('unauthorized', { status: 401 });
  }

  const { event } = (await req.json()) as { event?: RcEvent };
  if (!event) return new Response('no event', { status: 400 });
  if (event.type === 'TEST') return new Response('ok (test)', { status: 200 });

  const ids = eventUserIds(event);
  if (ids.length === 0) return new Response('ignored (anonymous user)', { status: 200 });

  // On any failure leave access as it is and answer 500: RevenueCat sends the event again.
  try {
    const key = Deno.env.get('REVENUECAT_SECRET_API_KEY');
    if (!key) throw new Error('REVENUECAT_SECRET_API_KEY is not set');
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    await Promise.all(
      ids.map(async (id) => {
        const access = accessFrom(await fetchSubscriber(id, key));
        const { error } = await admin.from('profiles').update(access).eq('id', id);
        if (error) throw error;
      }),
    );
  } catch (e) {
    console.error(e);
    return new Response('sync failed', { status: 500 });
  }
  return new Response('ok', { status: 200 });
});
