import type { Lang } from './types';

export const TRADES: { key: string; es: string; en: string }[] = [
  { key: 'general', es: 'Construcción general', en: 'General construction' },
  { key: 'painting', es: 'Pintura', en: 'Painting' },
  { key: 'drywall', es: 'Tablaroca / Drywall', en: 'Drywall' },
  { key: 'roofing', es: 'Techos (roofing)', en: 'Roofing' },
  { key: 'concrete', es: 'Concreto', en: 'Concrete' },
  { key: 'framing', es: 'Carpintería / Framing', en: 'Carpentry / Framing' },
  { key: 'flooring', es: 'Pisos', en: 'Flooring' },
  { key: 'tile', es: 'Azulejo / Cerámica', en: 'Tile' },
  { key: 'plumbing', es: 'Plomería', en: 'Plumbing' },
  { key: 'electrical', es: 'Electricidad', en: 'Electrical' },
  { key: 'hvac', es: 'Aire acondicionado y calefacción', en: 'HVAC' },
  { key: 'landscaping', es: 'Jardinería', en: 'Landscaping' },
  { key: 'cleaning', es: 'Limpieza', en: 'Cleaning' },
  { key: 'moving', es: 'Mudanzas', en: 'Moving' },
  { key: 'welding', es: 'Soldadura', en: 'Welding' },
  { key: 'other', es: 'Otro', en: 'Other' },
];

export function tradeLabel(key: string, lang: Lang): string {
  const t = TRADES.find((x) => x.key === key);
  return t ? t[lang] : key;
}
