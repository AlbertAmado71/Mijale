/**
 * Marketing site behavior (docs/index.html): English/Spanish switch and the trade list.
 * Built into docs/site.js by `npm run build:web`.
 */
import { ICON_PATHS } from '../src/lib/iconPaths';
import { TRADES } from '../src/lib/trades';
import type { Lang } from '../src/lib/types';

const KEY = 'mijale.site.lang';
const fromUrl = new URLSearchParams(location.search).get('lang');
let lang: Lang =
  fromUrl === 'en' || fromUrl === 'es'
    ? fromUrl
    : ((localStorage.getItem(KEY) as Lang | null) ??
      (navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en'));

function svg(name: string): string {
  return `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#C2410C" d="${ICON_PATHS[name] ?? ''}"/></svg>`;
}

function renderTrades() {
  const box = document.getElementById('trades');
  if (!box) return;
  box.innerHTML = TRADES.filter((t) => t.key !== 'other')
    .map((t) => `<span class="chip">${svg(t.icon)}<span>${t[lang]}</span></span>`)
    .join('');
}

function apply() {
  document.documentElement.lang = lang;
  document.querySelectorAll<HTMLElement>('[data-es]').forEach((el) => {
    const text = el.dataset[lang];
    if (text != null) el.textContent = text;
  });
  document.querySelectorAll<HTMLImageElement>('img[data-img]').forEach((img) => {
    img.src = `img/${img.dataset.img}-${lang}.webp`;
  });
  document.title =
    lang === 'es'
      ? 'MiJale — Cotizaciones en inglés y trabajo cerca de ti'
      : 'MiJale — Quotes in English and work near you';
  renderTrades();
}

document.querySelector('.lang')?.addEventListener('click', () => {
  lang = lang === 'es' ? 'en' : 'es';
  localStorage.setItem(KEY, lang);
  apply();
});

apply();
