// Supabase Edge Function (Contractor Plus): measure a property from the air.
// Given an address, returns a satellite photo (for tracing a yard or a roof in the app) with its scale, plus the
// roof size and pitch from Google's Solar API when Google has 3D roof data for that building.
// Deploy:  supabase functions deploy measure-property
// Secrets: GOOGLE_MAPS_API_KEY — a Google Cloud key with the Geocoding API, Maps Static API and Solar API enabled.
//          Restrict it to those three APIs. It never leaves the server.
import { createClient } from 'npm:@supabase/supabase-js@2';

const MONTHLY_LIMIT = 50;
const SQFT_PER_M2 = 10.7639;
const IMAGE_PX = 640; // Static Maps size; with scale=2 the image is 1280 × 1280.
const SCALE = 2;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

/** Meters per image pixel for a Web Mercator map at this latitude and zoom. */
const metersPerPixel = (lat: number, zoom: number) => (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom / SCALE;

/** Distance in meters between two points (haversine). */
function distance(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function toBase64(buf: ArrayBuffer) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

interface Segment { pitchDegrees?: number; azimuthDegrees?: number; stats?: { areaMeters2?: number; groundAreaMeters2?: number } }

/** Roof size from a Solar API buildingInsights response, or null when it has no usable roof data. */
function roofFrom(b: Record<string, any>, at: { lat: number; lng: number }) {
  const sp = b?.solarPotential;
  const whole = sp?.wholeRoofStats;
  const segs: Segment[] = Array.isArray(sp?.roofSegmentStats) ? sp.roofSegmentStats : [];
  const areaM2 = Number(whole?.areaMeters2) || segs.reduce((s, x) => s + (Number(x.stats?.areaMeters2) || 0), 0);
  if (!(areaM2 > 0)) return null;
  const groundM2 = Number(whole?.groundAreaMeters2) || segs.reduce((s, x) => s + (Number(x.stats?.groundAreaMeters2) || 0), 0);
  // Area-weighted pitch, as rise per 12 in of run (the way roofers say it: "6/12").
  let wSum = 0, pSum = 0;
  for (const x of segs) {
    const w = Number(x.stats?.areaMeters2) || 0;
    if (w > 0 && Number.isFinite(x.pitchDegrees)) { wSum += w; pSum += w * Number(x.pitchDegrees); }
  }
  const pitchDeg = wSum ? pSum / wSum : null;
  const center = b?.center ? { lat: Number(b.center.latitude), lng: Number(b.center.longitude) } : null;
  const areaSqft = Math.round(areaM2 * SQFT_PER_M2);
  const facets = segs.length;
  const wastePct = facets > 8 ? 15 : 10; // more hips and valleys, more cutting waste
  return {
    area_sqft: areaSqft,
    footprint_sqft: groundM2 ? Math.round(groundM2 * SQFT_PER_M2) : null,
    squares: Math.round(areaSqft / 10) / 10,
    waste_pct: wastePct,
    squares_with_waste: Math.ceil((areaSqft * (1 + wastePct / 100)) / 100 * 3) / 3, // bundles: 3 per square
    pitch_degrees: pitchDeg === null ? null : Math.round(pitchDeg * 10) / 10,
    pitch_rise: pitchDeg === null ? null : Math.round(Math.tan((pitchDeg * Math.PI) / 180) * 12),
    facets,
    quality: String(b?.imageryQuality ?? ''),
    imagery_date: b?.imageryDate ? [b.imageryDate.year, b.imageryDate.month, b.imageryDate.day].filter(Boolean).join('-') : '',
    // findClosest returns the nearest building it knows; warn when that is not right at the address.
    distance_m: center ? Math.round(distance(at, center)) : null,
  };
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
  if (status === 'limit') return json({ error: 'limit' }, 429);
  if (status !== 'ok') return json({ error: 'check_failed' }, 500);

  const key = Deno.env.get('GOOGLE_MAPS_API_KEY');
  if (!key) return json({ error: 'not_configured' }, 503);

  let body: { address?: unknown; zoom?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }
  const address = String(body.address ?? '').trim().slice(0, 200);
  const zoom = Number(body.zoom) === 19 ? 19 : 20;
  if (address.length < 5) return json({ error: 'bad_request' }, 400);

  try {
    // 1. Address → coordinates.
    const g = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?region=us&address=${encodeURIComponent(address)}&key=${key}`,
    ).then((r) => r.json());
    const top = g?.results?.[0];
    if (g?.status === 'ZERO_RESULTS' || !top) return json({ error: 'address_not_found' }, 404);
    if (g?.status !== 'OK') {
      console.error('geocode', g?.status, g?.error_message);
      return json({ error: 'maps_failed' }, 502);
    }
    const at = { lat: Number(top.geometry.location.lat), lng: Number(top.geometry.location.lng) };

    // 2. Satellite photo centered on the address, and 3. roof data — in parallel.
    const imgUrl =
      `https://maps.googleapis.com/maps/api/staticmap?center=${at.lat},${at.lng}&zoom=${zoom}` +
      `&size=${IMAGE_PX}x${IMAGE_PX}&scale=${SCALE}&maptype=satellite&format=jpg&key=${key}`;
    const solarUrl =
      `https://solar.googleapis.com/v1/buildingInsights:findClosest?location.latitude=${at.lat}` +
      `&location.longitude=${at.lng}&requiredQuality=LOW&key=${key}`;
    const [imgRes, solarRes] = await Promise.all([fetch(imgUrl), fetch(solarUrl)]);
    if (!imgRes.ok || !(imgRes.headers.get('content-type') ?? '').startsWith('image/')) {
      console.error('staticmap', imgRes.status, await imgRes.text().catch(() => ''));
      return json({ error: 'maps_failed' }, 502);
    }
    const image = toBase64(await imgRes.arrayBuffer());
    let roof = null;
    if (solarRes.ok) roof = roofFrom(await solarRes.json(), at);
    else if (solarRes.status !== 404) console.error('solar', solarRes.status, await solarRes.text().catch(() => ''));
    // Ignore a "closest building" that is clearly a neighbor's.
    if (roof && roof.distance_m !== null && roof.distance_m > 35) roof = null;

    await supabase.rpc('plus_record', { p_kind: 'measure' });
    return json({
      address: String(top.formatted_address ?? address),
      lat: at.lat,
      lng: at.lng,
      zoom,
      image,
      image_px: IMAGE_PX * SCALE,
      meters_per_px: metersPerPixel(at.lat, zoom),
      roof,
    });
  } catch (e) {
    console.error(e);
    return json({ error: 'maps_failed' }, 502);
  }
});
