// Supabase Edge Function (Contractor Plus): aerial photo of a property, for tracing a roof or yard in the app.
// The photos are public state imagery (see providers.ts), the address lookup is the US Census Bureau's. No keys needed.
// Deploy:  supabase functions deploy measure-property
import { createClient } from 'npm:@supabase/supabase-js@2';
import { IMAGE_PX, metersPerPixel, photoUrl, SOURCES, type Zoom } from './providers.ts';

const MONTHLY_LIMIT = 50;
const TIMEOUT_MS = 25_000;
/** A photo with no imagery (outside the area flown) is a flat color and compresses to almost nothing. */
const BLANK_BYTES = 20_000;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

function toBase64(buf: ArrayBuffer) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return json({ error: 'unauthorized' }, 401);
  const { data: status } = await supabase.rpc('plus_check', { p_kind: 'measure', p_limit: MONTHLY_LIMIT });
  if (status === 'plus_required') return json({ error: 'plus_required' }, 402);

  let body: { address?: unknown; state?: unknown; lat?: unknown; lng?: unknown; zoom?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }
  const address = String(body.address ?? '').trim().slice(0, 200);
  const zoom: Zoom = body.zoom === 'near' ? 'near' : 'far';
  // Moving or zooming the photo of an address that was already found does not count as another measurement.
  const moving = typeof body.lat === 'number' && typeof body.lng === 'number' && typeof body.state === 'string';
  if (status === 'limit' && !moving) return json({ error: 'limit' }, 429);
  if (status !== 'ok' && status !== 'limit') return json({ error: 'check_failed' }, 500);
  if (!moving && address.length < 5) return json({ error: 'bad_request' }, 400);

  try {
    let at: { lat: number; lng: number }, state: string, found = address;
    if (moving) {
      at = { lat: body.lat as number, lng: body.lng as number };
      state = body.state as string;
      if (!(Math.abs(at.lat) < 72 && Math.abs(at.lng) <= 180)) return json({ error: 'bad_request' }, 400);
    } else {
      const res = await fetch(
        `https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?benchmark=Public_AR_Current&format=json&address=${encodeURIComponent(address)}`,
        { signal: AbortSignal.timeout(TIMEOUT_MS) },
      );
      if (!res.ok) throw new Error(`geocoder ${res.status}`);
      const top = (await res.json())?.result?.addressMatches?.[0];
      if (!top) return json({ error: 'address_not_found' }, 404);
      at = { lat: Number(top.coordinates.y), lng: Number(top.coordinates.x) };
      state = String(top.addressComponents?.state ?? '');
      found = String(top.matchedAddress ?? address);
    }
    const source = Object.hasOwn(SOURCES, state) ? SOURCES[state] : null;
    if (!source) return json({ error: 'state_not_covered', state }, 422);

    const img = await fetch(photoUrl(source, at, zoom), { signal: AbortSignal.timeout(TIMEOUT_MS) });
    // These services answer 200 with a JSON error, so check that it really is a photo.
    if (!img.ok || !(img.headers.get('content-type') ?? '').startsWith('image/')) {
      console.error('photo', state, img.status, (await img.text().catch(() => '')).slice(0, 300));
      return json({ error: 'photo_failed' }, 502);
    }
    const buf = await img.arrayBuffer();
    if (buf.byteLength < BLANK_BYTES) return json({ error: 'photo_failed' }, 502);
    const image = toBase64(buf);
    if (!moving) await supabase.rpc('plus_record', { p_kind: 'measure' });
    return json({
      address: found, state, lat: at.lat, lng: at.lng, zoom, image,
      image_px: IMAGE_PX, meters_per_px: metersPerPixel(zoom), credit: source.credit,
    });
  } catch (e) {
    console.error(e);
    return json({ error: 'photo_failed' }, 502);
  }
});
