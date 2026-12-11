import * as Location from 'expo-location';

export function distanceMiles(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export interface Place {
  lat: number;
  lng: number;
  city?: string;
  state?: string;
  zip?: string;
}

async function ensurePermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}

/** Current device position plus a best-effort reverse geocode. */
export async function currentPlace(): Promise<Place | null> {
  if (!(await ensurePermission())) return null;
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  const place: Place = { lat: pos.coords.latitude, lng: pos.coords.longitude };
  try {
    const [r] = await Location.reverseGeocodeAsync({ latitude: place.lat, longitude: place.lng });
    if (r) {
      place.city = r.city ?? r.subregion ?? undefined;
      place.state = r.region ?? undefined;
      place.zip = r.postalCode ?? undefined;
    }
  } catch {
    // Reverse geocoding is optional.
  }
  return place;
}

/** Turn "Houston, TX" or "77001" into coordinates using the device geocoder. */
export async function geocode(query: string): Promise<Place | null> {
  const q = query.trim();
  if (!q) return null;
  try {
    await ensurePermission();
    const q2 = /^\d{5}$/.test(q) ? `${q}, USA` : q;
    const [r] = await Location.geocodeAsync(q2);
    return r ? { lat: r.latitude, lng: r.longitude } : null;
  } catch {
    return null;
  }
}
