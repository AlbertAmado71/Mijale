/**
 * Customer quote page (docs/q/). The contractor texts the customer a link with a random token;
 * this page shows the quote and lets the customer approve or decline it. No account needed.
 * Built into docs/q/app.js by `npm run build:quote-page`.
 */
import { ICON_PATHS } from '../src/lib/iconPaths';
import { money } from '../src/lib/i18n';
import { groupBySection, tradeIcon, tradeLabel } from '../src/lib/trades';
import type { Lang, LineItem, QuoteStatus } from '../src/lib/types';

declare const __SUPABASE_URL__: string;
declare const __SUPABASE_ANON_KEY__: string;

interface SharedQuote {
  quote_number: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  job_address: string;
  trade: string;
  title: string;
  title_tr: string;
  notes: string;
  notes_tr: string;
  items: LineItem[];
  tax_rate: number;
  valid_days: number;
  source_lang: Lang;
  target_lang: Lang;
  status: QuoteStatus;
  created_at: string;
  responded_at: string | null;
  response_name: string;
  contractor: {
    business_name: string;
    phone: string;
    email: string;
    business_address: string;
    website: string;
    license_number: string;
  };
  logo: string | null;
}

const T = {
  en: {
    estimate: 'ESTIMATE',
    date: 'Date',
    validUntil: 'Valid until',
    preparedFor: 'Prepared for',
    jobSite: 'Job site',
    scope: 'Scope of work',
    subtotal: 'Subtotal',
    tax: 'Tax',
    total: 'Total',
    notes: 'Notes & terms',
    license: 'License',
    sectionSubtotal: 'Section subtotal',
    respondTitle: 'Do you approve this estimate?',
    yourName: 'Your full name',
    note: 'Message for the contractor (optional)',
    approve: 'Approve estimate',
    decline: 'Decline',
    confirmApprove: (n: string) => `Approve this estimate as ${n}?`,
    confirmDecline: 'Decline this estimate?',
    nameRequired: 'Please type your full name.',
    approvedBy: (n: string, d: string) => `Approved by ${n} on ${d}.`,
    declinedBy: (n: string, d: string) => `Declined by ${n} on ${d}.`,
    approvedThanks: 'Thank you! Your approval was sent to the contractor.',
    declinedThanks: 'Thank you. Your answer was sent to the contractor.',
    expired: (d: string) => `This estimate expired on ${d}. Contact the contractor for an updated estimate.`,
    call: 'Call',
    text: 'Text',
    print: 'Save or print',
    notFound: 'This estimate link is not valid. Ask the contractor to send it again.',
    loadError: 'Could not load the estimate. Check your connection and try again.',
    retry: 'Try again',
    sending: 'Sending…',
    sentWith: 'Sent with MiJale',
    acceptNote: 'By approving, you accept this estimate and its terms.',
  },
  es: {
    estimate: 'COTIZACIÓN',
    date: 'Fecha',
    validUntil: 'Válida hasta',
    preparedFor: 'Preparada para',
    jobSite: 'Dirección de la obra',
    scope: 'Trabajo a realizar',
    subtotal: 'Subtotal',
    tax: 'Impuesto',
    total: 'Total',
    notes: 'Notas y condiciones',
    license: 'Licencia',
    sectionSubtotal: 'Subtotal de la sección',
    respondTitle: '¿Aprueba esta cotización?',
    yourName: 'Su nombre completo',
    note: 'Mensaje para el contratista (opcional)',
    approve: 'Aprobar cotización',
    decline: 'Rechazar',
    confirmApprove: (n: string) => `¿Aprobar esta cotización como ${n}?`,
    confirmDecline: '¿Rechazar esta cotización?',
    nameRequired: 'Escriba su nombre completo.',
    approvedBy: (n: string, d: string) => `Aprobada por ${n} el ${d}.`,
    declinedBy: (n: string, d: string) => `Rechazada por ${n} el ${d}.`,
    approvedThanks: '¡Gracias! Su aprobación ya le llegó al contratista.',
    declinedThanks: 'Gracias. Su respuesta ya le llegó al contratista.',
    expired: (d: string) => `Esta cotización venció el ${d}. Comuníquese con el contratista para una nueva.`,
    call: 'Llamar',
    text: 'Mensaje',
    print: 'Guardar o imprimir',
    notFound: 'Este enlace de cotización no es válido. Pídale al contratista que se lo envíe de nuevo.',
    loadError: 'No se pudo cargar la cotización. Revise su conexión e intente de nuevo.',
    retry: 'Intentar de nuevo',
    sending: 'Enviando…',
    sentWith: 'Enviada con MiJale',
    acceptNote: 'Al aprobar, acepta esta cotización y sus condiciones.',
  },
};

const root = document.getElementById('app')!;
const token = new URLSearchParams(location.search).get('t') ?? '';
const browserLang: Lang = navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en';

async function rpc<R>(fn: string, body: Record<string, unknown>): Promise<R> {
  const res = await fetch(`${__SUPABASE_URL__}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      apikey: __SUPABASE_ANON_KEY__,
      Authorization: `Bearer ${__SUPABASE_ANON_KEY__}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error((data && (data.message as string)) || `HTTP ${res.status}`);
  return data as R;
}

/** Tiny element builder. Text is always set with textContent (never parsed as HTML). */
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: (Node | string | null | false | undefined)[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  for (const c of children) if (c) e.append(c);
  return e;
}

function icon(name: string, size = 20, color = '#C2410C'): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('fill', color);
  path.setAttribute('d', ICON_PATHS[name] ?? '');
  svg.append(path);
  return svg;
}

const safeLogo = (logo: string | null) =>
  logo && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(logo) ? logo : null;
const telHref = (p: string) => p.replace(/[^\d+]/g, '');

function message(text: string, retry = false) {
  const L = T[browserLang];
  root.replaceChildren(
    el(
      'div',
      { class: 'card center' },
      el('p', {}, text),
      retry ? el('button', { class: 'btn secondary', onclick: 'location.reload()' }, L.retry) : null,
    ),
  );
}

function render(q: SharedQuote) {
  const lang = q.target_lang;
  const L = T[lang];
  document.documentElement.lang = lang;
  const tr = q.source_lang !== q.target_lang;
  const title = tr ? q.title_tr || q.title : q.title;
  const notes = tr ? q.notes_tr || q.notes : q.notes;
  const itemText = (i: LineItem) => (tr ? i.description_tr || i.description : i.description);
  const fmt = (d: Date) =>
    d.toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const created = new Date(q.created_at);
  const validUntil = new Date(created.getTime() + (q.valid_days || 30) * 86400_000);
  const expired = Date.now() > validUntil.getTime();
  const subtotal = q.items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.unit_price) || 0), 0);
  const tax = Math.round(subtotal * (Number(q.tax_rate) || 0)) / 100;
  const c = q.contractor;
  document.title = `${L.estimate} #${q.quote_number} · ${c.business_name}`;

  const logo = safeLogo(q.logo);
  const header = el(
    'header',
    { class: 'top' },
    el(
      'div',
      { class: 'head' },
      logo ? el('img', { class: 'logo', src: logo, alt: c.business_name }) : null,
      el(
        'div',
        {},
        el('div', { class: 'biz' }, c.business_name),
        c.business_address ? el('div', { class: 'muted' }, c.business_address) : null,
        c.phone ? el('div', { class: 'muted' }, c.phone) : null,
        c.email ? el('div', { class: 'muted' }, c.email) : null,
        c.website ? el('div', { class: 'muted' }, c.website) : null,
        c.license_number ? el('div', { class: 'muted' }, `${L.license}: ${c.license_number}`) : null,
      ),
    ),
    el(
      'div',
      { class: 'badge' },
      el('h1', {}, L.estimate),
      el('div', {}, `# ${q.quote_number}`),
      el('div', { class: 'muted' }, `${L.date}: ${fmt(created)}`),
      el('div', { class: 'muted' }, `${L.validUntil}: ${fmt(validUntil)}`),
    ),
  );

  const contact =
    c.phone &&
    el(
      'div',
      { class: 'row no-print' },
      el('a', { class: 'btn secondary', href: `tel:${telHref(c.phone)}` }, icon('phone', 18), L.call),
      el('a', { class: 'btn secondary', href: `sms:${telHref(c.phone)}` }, icon('message-text', 18), L.text),
    );

  const parties = el(
    'div',
    { class: 'grid' },
    el(
      'div',
      {},
      el('div', { class: 'label' }, L.preparedFor),
      el('b', {}, q.customer_name),
      q.customer_phone ? el('div', {}, q.customer_phone) : null,
      q.customer_email ? el('div', {}, q.customer_email) : null,
    ),
    q.job_address ? el('div', {}, el('div', { class: 'label' }, L.jobSite), el('div', {}, q.job_address)) : null,
  );

  const trade = q.trade || 'general';
  const scope = el(
    'div',
    { class: 'scope' },
    el('div', { class: 'tbadge' }, icon(tradeIcon(trade), 24)),
    el('div', {}, el('div', { class: 'trade' }, tradeLabel(trade, lang)), el('h2', {}, L.scope)),
  );

  const sections = groupBySection(q.items).map((sec) =>
    el(
      'section',
      { class: 'sec' },
      el('div', { class: 'sechead' }, icon(sec.icon, 18), el('span', {}, sec[lang])),
      ...sec.items.map((i) =>
        el(
          'div',
          { class: 'item' },
          el(
            'div',
            { class: 'desc' },
            el('div', {}, itemText(i)),
            el('div', { class: 'muted small' }, `${i.qty} × ${money(Number(i.unit_price) || 0, lang)}`),
          ),
          el('div', { class: 'amt' }, money((Number(i.qty) || 0) * (Number(i.unit_price) || 0), lang)),
        ),
      ),
      el(
        'div',
        { class: 'secsub' },
        `${L.sectionSubtotal}: `,
        money(
          sec.items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.unit_price) || 0), 0),
          lang,
        ),
      ),
    ),
  );

  const totals = el(
    'div',
    { class: 'totals' },
    el('div', {}, el('span', {}, L.subtotal), el('span', {}, money(subtotal, lang))),
    el('div', {}, el('span', {}, `${L.tax} (${q.tax_rate || 0}%)`), el('span', {}, money(tax, lang))),
    el('div', { class: 'grand' }, el('span', {}, L.total), el('span', {}, money(subtotal + tax, lang))),
  );

  const notesBox = notes ? el('div', { class: 'notes' }, el('div', { class: 'label' }, L.notes), notes) : null;

  root.replaceChildren(
    el(
      'div',
      { class: 'card' },
      header,
      contact,
      parties,
      scope,
      el('div', { class: 'title' }, title),
      ...sections,
      totals,
      notesBox,
    ),
    responseBlock(q, L, fmt, expired, validUntil),
    el(
      'div',
      { class: 'row center no-print' },
      el('button', { class: 'btn ghost', onclick: 'window.print()' }, icon('printer', 18, '#57534e'), L.print),
    ),
    el('p', { class: 'foot' }, L.sentWith),
  );
}

function responseBlock(
  q: SharedQuote,
  L: (typeof T)['en'],
  fmt: (d: Date) => string,
  expired: boolean,
  validUntil: Date,
): HTMLElement {
  if (q.status === 'accepted' || q.status === 'declined') {
    const when = q.responded_at ? fmt(new Date(q.responded_at)) : '';
    const accepted = q.status === 'accepted';
    return el(
      'div',
      { class: `card answer ${accepted ? 'ok' : 'no'}` },
      icon(accepted ? 'check-circle' : 'close-circle', 28, accepted ? '#15803D' : '#78716c'),
      el('div', {}, accepted ? L.approvedBy(q.response_name, when) : L.declinedBy(q.response_name, when)),
    );
  }
  if (expired) return el('div', { class: 'card answer no' }, el('div', {}, L.expired(fmt(validUntil))));

  const name = el('input', {
    id: 'name',
    type: 'text',
    autocomplete: 'name',
    maxlength: '120',
    value: q.customer_name,
  });
  const note = el('textarea', { id: 'note', rows: '3', maxlength: '1000' });
  const error = el('p', { class: 'error', role: 'alert' });
  const approve = el('button', { class: 'btn approve' }, icon('check', 20, '#fff'), L.approve);
  const decline = el('button', { class: 'btn secondary' }, L.decline);

  const answer = async (accept: boolean) => {
    error.textContent = '';
    const n = name.value.trim();
    if (n.length < 2) {
      error.textContent = L.nameRequired;
      name.focus();
      return;
    }
    if (!confirm(accept ? L.confirmApprove(n) : L.confirmDecline)) return;
    approve.disabled = decline.disabled = true;
    const label = accept ? approve : decline;
    const original = label.textContent;
    label.textContent = L.sending;
    try {
      await rpc<string>('respond_to_quote', { p_token: token, p_accept: accept, p_name: n, p_note: note.value });
      const fresh = await rpc<SharedQuote | null>('get_shared_quote', { p_token: token });
      if (fresh) render(fresh);
      const thanks = el('div', { class: 'card thanks no-print' }, accept ? L.approvedThanks : L.declinedThanks);
      root.prepend(thanks);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      const msg = (e as Error).message;
      if (msg.includes('ALREADY_ANSWERED') || msg.includes('QUOTE_EXPIRED')) {
        const fresh = await rpc<SharedQuote | null>('get_shared_quote', { p_token: token }).catch(() => null);
        if (fresh) return render(fresh);
      }
      error.textContent = msg.includes('NAME_REQUIRED') ? L.nameRequired : L.loadError;
      approve.disabled = decline.disabled = false;
      label.textContent = original;
    }
  };
  approve.addEventListener('click', () => void answer(true));
  decline.addEventListener('click', () => void answer(false));

  return el(
    'div',
    { class: 'card respond no-print' },
    el('h2', {}, L.respondTitle),
    el('label', { for: 'name' }, L.yourName),
    name,
    el('label', { for: 'note' }, L.note),
    note,
    error,
    approve,
    decline,
    el('p', { class: 'muted small center' }, L.acceptNote),
  );
}

async function main() {
  const L = T[browserLang];
  if (!/^[0-9a-f-]{36}$/i.test(token)) return message(L.notFound);
  try {
    const q = await rpc<SharedQuote | null>('get_shared_quote', { p_token: token });
    if (!q) return message(L.notFound);
    render(q);
  } catch {
    message(L.loadError, true);
  }
}

void main();
