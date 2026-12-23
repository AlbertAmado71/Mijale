// Offline stand-in for the draft-quote server function, used in demo mode (no backend).
// Only understands digits ("9 galones a 78"), not numbers in words; good enough for demos and tests.
import { glossaryTranslate } from './glossary';
import type { Lang, PhotoEstimate, PropertyMeasure, QuoteDraft, QuoteSection } from './types';

const SECTION_WORDS: [QuoteSection, RegExp][] = [
  ['materials', /material|pintura|galon|gallon|cinta|tape|madera|wood|lumber|bolsa|bag|cemento|cement|shingle|ladrillo|brick|tubo|pipe|cable|paint/i],
  ['equipment', /renta|rent|andamio|scaffold|equipo|equipment|herramienta|tool|dumpster|contenedor/i],
  ['permits', /permiso|permit|inspecci/i],
  ['cleanup', /limpieza|limpiar|clean|basura|trash|debris|desecho|haul/i],
];

const TRADE_WORDS: [string, RegExp][] = [
  ['painting', /pint|paint/i], ['roofing', /techo|roof|shingle/i], ['drywall', /drywall|tablaroca/i],
  ['concrete', /concreto|concrete|cemento/i], ['flooring', /piso|floor/i], ['tile', /azulejo|cer[aá]mica|tile/i],
  ['plumbing', /plomer|plumb|tuber/i], ['electrical', /el[eé]ctric|electric/i], ['framing', /carpinter|framing|cerca|fence/i],
  ['landscaping', /jard[ií]n|landscap|pasto|grass/i], ['masonry', /ladrillo|piedra|brick|stone|mason/i],
];

export function demoDraft(transcript: string, from: Lang, to: Lang): QuoteDraft {
  const tr = (s: string) => (from === to ? '' : glossaryTranslate(s, from, to));
  const parts = transcript.split(/[;\n]+|\.(?!\d)/).map((x) => x.trim()).filter(Boolean);
  let customer = '';
  let address = '';
  let tax = -1;
  const items: QuoteDraft['items'] = [];
  const scope: string[] = [];
  for (const p of parts) {
    const c = p.match(/(?:cotizaci[oó]n|estimado|quote|presupuesto)\s+(?:para|for)\s+([^,]+)/i);
    if (c) { customer = c[1].trim(); const a = p.match(/(?:en el|en la|at)\s+(.+)$/i); if (a) address = a[1].trim(); continue; }
    const tx = p.match(/(?:impuesto|tax)\D*([\d.]+)/i);
    if (tx) { tax = Number(tx[1]); continue; }
    const nums = [...p.matchAll(/\$?\s*(\d+(?:[.,]\d+)?)/g)].map((m) => Number(m[1].replace(',', '')));
    if (!nums.length) { scope.push(p); continue; }
    const per = p.match(/(\d+)\s+\D*?\s(?:a|at|de)\s+\$?(\d+(?:\.\d+)?)\s*(?:cada|each|c\/u)?/i);
    const qty = per ? Number(per[1]) : 1;
    const price = per ? Number(per[2]) : nums[nums.length - 1];
    const description = p.replace(/\s+(?:a|at|de)\s+\$?\d+(?:\.\d+)?.*$/i, '').replace(/,?\s*(?:mano de obra|labor)?\s*\$?\s*\d+(?:[.,]\d+)?(?:\s*(?:d[oó]lares|dollars))?\s*(?:cada uno|each)?\s*$/i, '').trim() || p;
    const section = SECTION_WORDS.find(([, re]) => re.test(p))?.[0] ?? 'labor';
    items.push({ section, description, description_tr: tr(description), qty, unit_price: price, price_missing: false });
  }
  const title = scope[0] ?? items[0]?.description ?? transcript.slice(0, 80);
  const trade = TRADE_WORDS.find(([, re]) => re.test(transcript))?.[0] ?? 'general';
  return {
    customer_name: customer, customer_phone: '', customer_email: '', job_address: address, trade,
    title, title_tr: tr(title), notes: '', notes_tr: '', tax_rate: tax, items,
  };
}

/** Offline stand-in for the photo-estimate server function: a fixed, realistic example (demo mode only). */
export function demoPhotoEstimate(note: string, from: Lang, to: Lang): PhotoEstimate {
  const tr = (s: string) => (from === to ? '' : glossaryTranslate(s, from, to));
  const roof = /roof|shingle|teja|techo de (la )?casa/i.test(note);
  const es = from === 'es';
  const rows: [QuoteSection, string, string, number, number][] = roof
    ? [
        ['materials', es ? 'Tejas asfálticas (shingles), paquete' : 'Asphalt shingles, bundle', 'Asphalt shingles, bundle', 72, 38],
        ['materials', es ? 'Membrana sintética (underlayment), rollo' : 'Synthetic underlayment, roll', 'Synthetic underlayment, roll', 6, 95],
        ['materials', es ? 'Clavos para techo, caja' : 'Roofing nails, box', 'Roofing nails, box', 4, 42],
        ['labor', es ? 'Quitar techo viejo e instalar techo nuevo, por cuadro' : 'Tear off and install new roof, per square', 'Tear off and install new roof, per square', 22, 185],
        ['cleanup', es ? 'Contenedor de basura (dumpster)' : 'Dumpster rental', 'Dumpster rental', 1, 450],
      ]
    : [
        ['materials', es ? 'Pintura interior lavable, galón' : 'Washable interior paint, gallon', 'Washable interior paint, gallon', 4, 42],
        ['materials', es ? 'Primer (sellador), galón' : 'Primer, gallon', 'Primer, gallon', 2, 28],
        ['materials', es ? 'Cinta, plástico y lija' : 'Tape, plastic and sandpaper', 'Tape, plastic and sandpaper', 1, 45],
        ['labor', es ? 'Resanar y preparar paredes' : 'Patch and prep walls', 'Patch and prep walls', 1, 180],
        ['labor', es ? 'Pintar paredes y techo, 2 manos' : 'Paint walls and ceiling, 2 coats', 'Paint walls and ceiling, 2 coats', 1, 650],
        ['cleanup', es ? 'Limpieza final' : 'Final cleanup', 'Final cleanup', 1, 60],
      ];
  const items = rows.map(([section, description, , qty, unit_price]) => ({
    section, description, description_tr: tr(description), qty, unit_price, price_missing: false,
  }));
  const total = items.reduce((s, i) => s + i.qty * i.unit_price, 0);
  const title = roof
    ? es ? 'Cambio de techo de tejas asfálticas' : 'Asphalt shingle roof replacement'
    : es ? 'Pintura interior de sala' : 'Interior living room painting';
  return {
    usable: true,
    trade: roof ? 'roofing' : 'painting',
    title,
    title_tr: tr(title),
    summary: roof
      ? es ? 'Techo de dos aguas con tejas gastadas. El estimado incluye quitar el techo viejo, materiales e instalación.'
        : 'Gable roof with worn shingles. The estimate covers tear-off, materials and installation.'
      : es ? 'Sala con paredes en buen estado y algunos hoyos pequeños. Incluye preparación y 2 manos de pintura.'
        : 'Living room with walls in good shape and a few small holes. Includes prep and 2 coats of paint.',
    assumptions: roof
      ? es ? ['Unos 2,000 pies² de techo (20 cuadros) + 10% de desperdicio', 'Inclinación media, de unos 6/12', 'Una sola capa de tejas viejas']
        : ['About 2,000 sq ft of roof (20 squares) + 10% waste', 'Medium pitch, about 6/12', 'A single layer of old shingles']
      : es ? ['Sala de unos 14 × 16 pies, techo de 8 pies', 'Unos 680 pies² de pared y 225 pies² de techo', 'Mismo color que el actual']
        : ['Room about 14 × 16 ft, 8 ft ceiling', 'About 680 sq ft of wall and 225 sq ft of ceiling', 'Same color as now'],
    confidence: 'medium',
    total_low: Math.round((total * 0.85) / 10) * 10,
    total_high: Math.round((total * 1.2) / 10) * 10,
    notes: '',
    notes_tr: '',
    items,
  };
}

/** A drawn top-down view of a house and yard, so measuring can be tried without Google (demo mode only). */
const DEMO_AERIAL = require('../../assets/demo/aerial.jpg');

export function demoMeasure(address: string): PropertyMeasure {
  return {
    address: address.trim() || '1234 Main St, Houston, TX',
    lat: 29.7604,
    lng: -95.3698,
    zoom: 20,
    image: '',
    image_asset: DEMO_AERIAL,
    image_px: 1280,
    // At this scale the house outline (520 × 380 px) is about 43 × 31 ft.
    meters_per_px: 0.0252,
    roof: {
      area_sqft: 2240, footprint_sqft: 1960, squares: 22.4, waste_pct: 10, squares_with_waste: 24.7,
      pitch_degrees: 26.6, pitch_rise: 6, facets: 4, quality: 'HIGH', imagery_date: '2025-03-14', distance_m: 3,
    },
  };
}
