import type { Lang, LineItem, QuoteSection } from './types';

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
  | 'toolbox'
  | 'account-hard-hat'
  | 'package-variant-closed'
  | 'tools'
  | 'file-certificate'
  | 'dump-truck'
  | 'dots-horizontal-circle';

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

/** Sections a quote's line items are grouped into, in display order. */
export const QUOTE_SECTIONS: { key: QuoteSection; es: string; en: string; icon: TradeIconName }[] = [
  { key: 'labor', icon: 'account-hard-hat', es: 'Mano de obra', en: 'Labor' },
  { key: 'materials', icon: 'package-variant-closed', es: 'Materiales', en: 'Materials' },
  { key: 'equipment', icon: 'tools', es: 'Equipo y renta', en: 'Equipment & rental' },
  { key: 'permits', icon: 'file-certificate', es: 'Permisos', en: 'Permits' },
  { key: 'cleanup', icon: 'dump-truck', es: 'Limpieza y desecho', en: 'Cleanup & disposal' },
  { key: 'other', icon: 'dots-horizontal-circle', es: 'Otros', en: 'Other' },
];

export const itemSection = (i: LineItem): QuoteSection => i.section ?? 'other';

/** Items grouped by section, in section order, skipping empty sections. Keeps item order. */
export function groupBySection<T extends LineItem>(items: T[]) {
  return QUOTE_SECTIONS.map((sec) => ({ ...sec, items: items.filter((i) => itemSection(i) === sec.key) })).filter(
    (g) => g.items.length > 0,
  );
}
