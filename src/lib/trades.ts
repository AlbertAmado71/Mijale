import type { Lang } from './types';

/** Icon names from MaterialCommunityIcons (bundled with @expo/vector-icons). */
export type TradeIconName =
  | 'hard-hat'
  | 'format-paint'
  | 'texture-box'
  | 'home-roof'
  | 'wall'
  | 'wheel-barrow'
  | 'excavator'
  | 'hand-saw'
  | 'layers'
  | 'view-grid'
  | 'pipe-wrench'
  | 'flash'
  | 'hvac'
  | 'mower'
  | 'broom'
  | 'dolly'
  | 'torch'
  | 'toolbox';

export const TRADES: { key: string; es: string; en: string; icon: TradeIconName }[] = [
  { key: 'general', icon: 'hard-hat', es: 'Construcción general', en: 'General construction' },
  { key: 'demolition', icon: 'excavator', es: 'Demolición', en: 'Demolition' },
  { key: 'painting', icon: 'format-paint', es: 'Pintura', en: 'Painting' },
  { key: 'drywall', icon: 'texture-box', es: 'Tablaroca / Drywall', en: 'Drywall' },
  { key: 'roofing', icon: 'home-roof', es: 'Techos (roofing)', en: 'Roofing' },
  { key: 'concrete', icon: 'wheel-barrow', es: 'Concreto', en: 'Concrete' },
  { key: 'masonry', icon: 'wall', es: 'Albañilería (piedra y ladrillo)', en: 'Masonry (stone & brick)' },
  { key: 'framing', icon: 'hand-saw', es: 'Carpintería / Framing', en: 'Carpentry / Framing' },
  { key: 'flooring', icon: 'layers', es: 'Pisos', en: 'Flooring' },
  { key: 'tile', icon: 'view-grid', es: 'Azulejo / Cerámica', en: 'Tile' },
  { key: 'plumbing', icon: 'pipe-wrench', es: 'Plomería', en: 'Plumbing' },
  { key: 'electrical', icon: 'flash', es: 'Electricidad', en: 'Electrical' },
  { key: 'hvac', icon: 'hvac', es: 'Aire acondicionado y calefacción', en: 'HVAC' },
  { key: 'landscaping', icon: 'mower', es: 'Jardinería', en: 'Landscaping' },
  { key: 'cleaning', icon: 'broom', es: 'Limpieza', en: 'Cleaning' },
  { key: 'moving', icon: 'dolly', es: 'Mudanzas', en: 'Moving' },
  { key: 'welding', icon: 'torch', es: 'Soldadura', en: 'Welding' },
  { key: 'other', icon: 'toolbox', es: 'Otro', en: 'Other' },
];

export function tradeLabel(key: string, lang: Lang): string {
  const t = TRADES.find((x) => x.key === key);
  return t ? t[lang] : key;
}

export function tradeIcon(key: string): TradeIconName {
  return TRADES.find((x) => x.key === key)?.icon ?? 'toolbox';
}
