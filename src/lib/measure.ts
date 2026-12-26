// Measuring a roof or yard from an aerial photo. No React Native imports, so it can be tested.

export type Pt = { x: number; y: number };

/** States with aerial photos we may use. Keep in step with supabase/functions/measure-property/providers.ts (tested). */
export const MEASURE_STATES = [
  { code: 'NC', es: 'Carolina del Norte', en: 'North Carolina' },
  { code: 'CT', es: 'Connecticut', en: 'Connecticut' },
  { code: 'DE', es: 'Delaware', en: 'Delaware' },
  { code: 'IN', es: 'Indiana', en: 'Indiana' },
  { code: 'KY', es: 'Kentucky', en: 'Kentucky' },
  { code: 'MD', es: 'Maryland', en: 'Maryland' },
  { code: 'NH', es: 'Nuevo Hampshire', en: 'New Hampshire' },
  { code: 'OH', es: 'Ohio', en: 'Ohio' },
  { code: 'TN', es: 'Tennessee', en: 'Tennessee' },
  { code: 'VT', es: 'Vermont', en: 'Vermont' },
  { code: 'DC', es: 'Washington, DC', en: 'Washington, DC' },
] as const;

export const stateList = (lang: 'es' | 'en') =>
  MEASURE_STATES.map((s) => s[lang]).sort((a, b) => a.localeCompare(b, lang)).join(', ');

export const SQFT_PER_M2 = 10.7639;
export const PITCHES = [0, 3, 4, 5, 6, 7, 8, 9, 10, 12];
export const WASTES = [5, 10, 15];

/** Area of a polygon (shoelace formula), in the points' units squared. */
export function polygonArea(pts: Pt[]) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
}

const side = (a: Pt, b: Pt, c: Pt) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));

/** True if two edges cross: the corners were not tapped in order and the area would be wrong. */
export function crosses(pts: Pt[]) {
  const n = pts.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // neighbors
      const a = pts[i], b = pts[i + 1], c = pts[j], d = pts[(j + 1) % n];
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
    }
  return false;
}

/** Roof surface is larger than its outline seen from above: multiply by the slope factor. */
export const pitchFactor = (rise: number) => Math.sqrt(1 + (rise / 12) ** 2);

/** Squares of 100 sq ft. With waste, rounded up to whole bundles (3 per square). */
export function squares(areaSqft: number, wastePct: number) {
  const bundles = Math.ceil(((areaSqft * (1 + wastePct / 100)) / 100) * 3 - 1e-9);
  return { net: Math.round(areaSqft / 10) / 10, bundles, withWaste: Math.round((bundles / 3) * 10) / 10 };
}

/** Move a point on the map by meters (east, north). */
export function shift(at: { lat: number; lng: number }, east: number, north: number) {
  const perDegree = (Math.PI / 180) * 6378137;
  return { lat: at.lat + north / perDegree, lng: at.lng + east / (perDegree * Math.cos((at.lat * Math.PI) / 180)) };
}
