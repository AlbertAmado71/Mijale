// Offline stand-in for the draft-quote server function, used in demo mode (no backend).
// Only understands digits ("9 galones a 78"), not numbers in words; good enough for demos and tests.
import { glossaryTranslate } from './glossary';
import type { Lang, QuoteDraft, QuoteSection } from './types';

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
