import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { config } from './config';
import { money, STRINGS } from './i18n';
import { ICON_PATHS } from './iconPaths';
import { groupBySection, tradeIcon, tradeLabel } from './trades';
import type { Lang, LineItem, Profile, Quote } from './types';

const svgIcon = (name: string, size: number, color = '#C2410C') =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><path fill="${color}" d="${ICON_PATHS[name] ?? ''}"/></svg>`;

/** Link the customer opens to view and approve the quote. */
export function quoteLink(q: Quote): string | null {
  return q.share_token ? `${config.quoteLinkBase}?t=${q.share_token}` : null;
}

/** Text message for the customer, in the customer's language. */
export function quoteTextMessage(q: Quote, contractor: Profile | null): string {
  const link = quoteLink(q) ?? '';
  const first = q.customer_name.trim().split(/\s+/)[0] ?? '';
  const biz = contractor?.business_name || contractor?.full_name || 'MiJale';
  const total = money(quoteTotals(q.items, q.tax_rate).total, q.target_lang);
  return q.target_lang === 'es'
    ? `Hola ${first}, ${biz} le envió la cotización #${q.quote_number} por ${total}. Véala y apruébela aquí: ${link}`
    : `Hi ${first}, ${biz} sent you estimate #${q.quote_number} for ${total}. View and approve it here: ${link}`;
}

export function quoteTotals(items: LineItem[], taxRate: number) {
  const subtotal = items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.unit_price) || 0), 0);
  const tax = Math.round(subtotal * (Number(taxRate) || 0)) / 100;
  return { subtotal, tax, total: subtotal + tax };
}

const esc = (s: string) =>
  (s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br/>');

/** Text the customer reads (translation when languages differ). */
function forCustomer(q: Quote) {
  const tr = q.source_lang !== q.target_lang;
  return {
    title: tr ? q.title_tr || q.title : q.title,
    notes: tr ? q.notes_tr || q.notes : q.notes,
    item: (i: LineItem) => (tr ? i.description_tr || i.description : i.description),
  };
}

const PDF_LABELS: Record<Lang, Record<string, string>> = {
  en: {
    quote: 'ESTIMATE',
    date: 'Date',
    validUntil: 'Valid until',
    preparedFor: 'Prepared for',
    jobSite: 'Job site',
    scope: 'Scope of work',
    desc: 'Description',
    qty: 'Qty',
    price: 'Unit price',
    amount: 'Amount',
    notes: 'Notes & terms',
    license: 'License',
    sign: 'Customer acceptance (signature & date)',
    sectionSubtotal: 'Section subtotal',
  },
  es: {
    quote: 'COTIZACIÓN',
    date: 'Fecha',
    validUntil: 'Válida hasta',
    preparedFor: 'Preparada para',
    jobSite: 'Dirección de la obra',
    scope: 'Trabajo a realizar',
    desc: 'Descripción',
    qty: 'Cant.',
    price: 'Precio unitario',
    amount: 'Importe',
    notes: 'Notas y condiciones',
    license: 'Licencia',
    sign: 'Acepto (firma y fecha del cliente)',
    sectionSubtotal: 'Subtotal de la sección',
  },
};

/** Only embed images we produced ourselves (PNG/JPEG data URLs). */
const safeLogo = (logo?: string | null) =>
  logo && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(logo) ? logo : null;

export function quoteHtml(
  q: Quote,
  contractor: Profile | null,
  bilingual: boolean,
  logo?: string | null,
): string {
  const lang = q.target_lang;
  const L = PDF_LABELS[lang];
  const S = STRINGS[lang];
  const c = forCustomer(q);
  const { subtotal, tax, total } = quoteTotals(q.items, q.tax_rate);
  const created = new Date(q.created_at);
  const valid = new Date(created.getTime() + (q.valid_days || 30) * 86400_000);
  const fmtDate = (d: Date) =>
    d.toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const showOrig = bilingual && q.source_lang !== q.target_lang;
  const orig = (s: string) => (showOrig && s ? `<div class="orig">${esc(s)}</div>` : '');

  const itemRow = (i: LineItem) => `<tr>
        <td>${esc(c.item(i))}${orig(i.description)}</td>
        <td class="n">${i.qty}</td>
        <td class="n">${money(i.unit_price, lang)}</td>
        <td class="n">${money(i.qty * i.unit_price, lang)}</td>
      </tr>`;
  const rows = groupBySection(q.items)
    .map(
      (sec) => `<tr class="sec"><td colspan="4"><span class="ico">${svgIcon(sec.icon, 16)}</span>${esc(sec[lang])}</td></tr>
      ${sec.items.map(itemRow).join('')}
      <tr class="secsub"><td colspan="3">${L.sectionSubtotal}</td><td class="n">${money(
        quoteTotals(sec.items, 0).subtotal,
        lang,
      )}</td></tr>`,
    )
    .join('');
  const trade = q.trade || 'general';

  const biz = contractor?.business_name || contractor?.full_name || '';
  const logoSrc = safeLogo(logo);
  const bizEmail = contractor?.business_email || contractor?.email || '';
  const website = contractor?.website || '';

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #1c1917; margin: 0; padding: 36px; font-size: 13px; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #C2410C; padding-bottom: 16px; }
  .head { display: flex; align-items: center; gap: 16px; }
  .logo { max-width: 170px; max-height: 80px; object-fit: contain; }
  .biz { font-size: 20px; font-weight: 700; }
  .muted { color: #78716c; }
  .badge { text-align: right; }
  .badge h1 { margin: 0; color: #C2410C; letter-spacing: 2px; font-size: 22px; }
  .grid { display: flex; gap: 24px; margin: 20px 0; }
  .grid > div { flex: 1; }
  .label { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #78716c; margin-bottom: 4px; }
  h2 { font-size: 15px; margin: 20px 0 6px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th { text-align: left; font-size: 10px; text-transform: uppercase; color: #78716c; border-bottom: 1px solid #e7e5e4; padding: 8px 6px; }
  td { padding: 10px 6px; border-bottom: 1px solid #f5f5f4; vertical-align: top; }
  .n { text-align: right; white-space: nowrap; }
  .scope { display: flex; align-items: center; gap: 10px; margin: 20px 0 6px; }
  .scope h2 { margin: 0; }
  .tbadge { width: 40px; height: 40px; border-radius: 20px; background: #FFEDD5; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .trade { font-size: 10px; font-weight: 700; color: #C2410C; text-transform: uppercase; letter-spacing: 1px; }
  tr.sec td { background: #FFF7ED; font-weight: 700; color: #1c1917; border-bottom: 2px solid #FED7AA; padding: 8px 6px; }
  .ico { display: inline-block; vertical-align: -3px; margin-right: 6px; }
  tr.secsub td { color: #78716c; font-size: 11px; text-align: right; border-bottom: none; padding: 4px 6px 12px; }
  .orig { color: #a8a29e; font-size: 11px; font-style: italic; margin-top: 2px; }
  .totals { margin-left: auto; width: 260px; margin-top: 12px; }
  .totals div { display: flex; justify-content: space-between; padding: 4px 6px; }
  .totals .grand { font-size: 17px; font-weight: 700; border-top: 2px solid #1c1917; margin-top: 4px; padding-top: 8px; }
  .notes { background: #faf7f2; border-radius: 8px; padding: 12px; margin-top: 20px; }
  .sign { margin-top: 48px; border-top: 1px solid #1c1917; width: 60%; padding-top: 6px; font-size: 11px; color: #78716c; }
  .foot { margin-top: 32px; font-size: 10px; color: #a8a29e; text-align: center; }
</style></head><body>
  <div class="top">
    <div class="head">
      ${logoSrc ? `<img class="logo" src="${logoSrc}" alt=""/>` : ''}
      <div>
        <div class="biz">${esc(biz)}</div>
        ${contractor?.business_address ? `<div class="muted">${esc(contractor.business_address)}</div>` : ''}
        ${contractor?.phone ? `<div class="muted">${esc(contractor.phone)}</div>` : ''}
        ${bizEmail ? `<div class="muted">${esc(bizEmail)}</div>` : ''}
        ${website ? `<div class="muted">${esc(website)}</div>` : ''}
        ${contractor?.license_number ? `<div class="muted">${L.license}: ${esc(contractor.license_number)}</div>` : ''}
      </div>
    </div>
    <div class="badge">
      <h1>${L.quote}</h1>
      <div># ${q.quote_number}</div>
      <div class="muted">${L.date}: ${fmtDate(created)}</div>
      <div class="muted">${L.validUntil}: ${fmtDate(valid)}</div>
    </div>
  </div>
  <div class="grid">
    <div><div class="label">${L.preparedFor}</div>
      <div><b>${esc(q.customer_name)}</b></div>
      ${q.customer_phone ? `<div>${esc(q.customer_phone)}</div>` : ''}
      ${q.customer_email ? `<div>${esc(q.customer_email)}</div>` : ''}
    </div>
    ${q.job_address ? `<div><div class="label">${L.jobSite}</div><div>${esc(q.job_address)}</div></div>` : ''}
  </div>
  <div class="scope">
    <div class="tbadge">${svgIcon(tradeIcon(trade), 24)}</div>
    <div><div class="trade">${esc(tradeLabel(trade, lang))}</div><h2>${L.scope}</h2></div>
  </div>
  <div>${esc(c.title)}</div>${orig(q.title)}
  <table>
    <thead><tr><th>${L.desc}</th><th class="n">${L.qty}</th><th class="n">${L.price}</th><th class="n">${L.amount}</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="totals">
    <div><span>${S.subtotal}</span><span>${money(subtotal, lang)}</span></div>
    <div><span>${S.tax} (${q.tax_rate || 0}%)</span><span>${money(tax, lang)}</span></div>
    <div class="grand"><span>${S.total}</span><span>${money(total, lang)}</span></div>
  </div>
  ${c.notes ? `<div class="notes"><div class="label">${L.notes}</div>${esc(c.notes)}${orig(q.notes)}</div>` : ''}
  <div class="sign">${L.sign}</div>
  <div class="foot">MiJale</div>
</body></html>`;
}

export async function shareQuotePdf(
  q: Quote,
  contractor: Profile | null,
  bilingual: boolean,
  logo?: string | null,
) {
  const { uri } = await Print.printToFileAsync({ html: quoteHtml(q, contractor, bilingual, logo) });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      UTI: 'com.adobe.pdf',
      dialogTitle: `Quote ${q.quote_number}`,
    });
  } else {
    await Print.printAsync({ uri });
  }
}
