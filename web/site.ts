/**
 * Marketing site behavior (docs/index.html): English/Spanish switch, icons, trade list,
 * monthly/yearly prices and the phone download bar.
 * Built into docs/site.js by `npm run build:web`.
 */
import { ICON_PATHS } from '../src/lib/iconPaths';
import { TRADES } from '../src/lib/trades';
import type { Lang } from '../src/lib/types';

// Feature-card icons (from @mdi/js 7.4.47, Apache-2.0).
const FEATURE_ICONS: Record<string, string> = {
  translate: 'M12.87,15.07L10.33,12.56L10.36,12.53C12.1,10.59 13.34,8.36 14.07,6H17V4H10V2H8V4H1V6H12.17C11.5,7.92 10.44,9.75 9,11.35C8.07,10.32 7.3,9.19 6.69,8H4.69C5.42,9.63 6.42,11.17 7.67,12.56L2.58,17.58L4,19L9,14L12.11,17.11L12.87,15.07M18.5,10H16.5L12,22H14L15.12,19H19.87L21,22H23L18.5,10M15.88,17L17.5,12.67L19.12,17H15.88Z',
  pdf: 'M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3M9.5 11.5C9.5 12.3 8.8 13 8 13H7V15H5.5V9H8C8.8 9 9.5 9.7 9.5 10.5V11.5M14.5 13.5C14.5 14.3 13.8 15 13 15H10.5V9H13C13.8 9 14.5 9.7 14.5 10.5V13.5M18.5 10.5H17V11.5H18.5V13H17V15H15.5V9H18.5V10.5M12 10.5H13V13.5H12V10.5M7 10.5H8V11.5H7V10.5Z',
  sections: 'M5 5V19H7V21H3V3H7V5H5M20 7H7V9H20V7M20 11H7V13H20V11M20 15H7V17H20V15Z',
  map: 'M12,2C15.31,2 18,4.66 18,7.95C18,12.41 12,19 12,19C12,19 6,12.41 6,7.95C6,4.66 8.69,2 12,2M12,6A2,2 0 0,0 10,8A2,2 0 0,0 12,10A2,2 0 0,0 14,8A2,2 0 0,0 12,6M20,19C20,21.21 16.42,23 12,23C7.58,23 4,21.21 4,19C4,17.71 5.22,16.56 7.11,15.83L7.75,16.74C6.67,17.19 6,17.81 6,18.5C6,19.88 8.69,21 12,21C15.31,21 18,19.88 18,18.5C18,17.81 17.33,17.19 16.25,16.74L16.89,15.83C18.78,16.56 20,17.71 20,19Z',
  crew: 'M12,5.5A3.5,3.5 0 0,1 15.5,9A3.5,3.5 0 0,1 12,12.5A3.5,3.5 0 0,1 8.5,9A3.5,3.5 0 0,1 12,5.5M5,8C5.56,8 6.08,8.15 6.53,8.42C6.38,9.85 6.8,11.27 7.66,12.38C7.16,13.34 6.16,14 5,14A3,3 0 0,1 2,11A3,3 0 0,1 5,8M19,8A3,3 0 0,1 22,11A3,3 0 0,1 19,14C17.84,14 16.84,13.34 16.34,12.38C17.2,11.27 17.62,9.85 17.47,8.42C17.92,8.15 18.44,8 19,8M5.5,18.25C5.5,16.18 8.41,14.5 12,14.5C15.59,14.5 18.5,16.18 18.5,18.25V20H5.5V18.25M0,20V18.5C0,17.11 1.89,15.94 4.45,15.6C3.86,16.28 3.5,17.22 3.5,18.25V20H0M24,20H20.5V18.25C20.5,17.22 20.14,16.28 19.55,15.6C22.11,15.94 24,17.11 24,18.5V20Z',
  status: 'M19,3H14.82C14.4,1.84 13.3,1 12,1C10.7,1 9.6,1.84 9.18,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5A2,2 0 0,0 19,3M12,3A1,1 0 0,1 13,4A1,1 0 0,1 12,5A1,1 0 0,1 11,4A1,1 0 0,1 12,3M7,7H17V5H19V19H5V5H7V7M7.5,13.5L9,12L11,14L15.5,9.5L17,11L11,17L7.5,13.5Z',
  briefcase: 'M16.5,12C19,12 21,14 21,16.5C21,17.38 20.75,18.21 20.31,18.9L23.39,22L22,23.39L18.88,20.32C18.19,20.75 17.37,21 16.5,21C14,21 12,19 12,16.5C12,14 14,12 16.5,12M16.5,14A2.5,2.5 0 0,0 14,16.5A2.5,2.5 0 0,0 16.5,19A2.5,2.5 0 0,0 19,16.5A2.5,2.5 0 0,0 16.5,14M10,2H14A2,2 0 0,1 16,4V6H20A2,2 0 0,1 22,8V13.03C20.85,11.21 18.82,10 16.5,10A6.5,6.5 0 0,0 10,16.5C10,18.25 10.69,19.83 11.81,21H4C2.89,21 2,20.1 2,19V8C2,6.89 2.89,6 4,6H8V4C8,2.89 8.89,2 10,2M14,6V4H10V6H14Z',
  shield: 'M10,17L6,13L7.41,11.59L10,14.17L16.59,7.58L18,9M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1Z',
  download: 'M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z',
  star: 'M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z',
};

const KEY = 'mijale.site.lang';
const fromUrl = new URLSearchParams(location.search).get('lang');
let lang: Lang =
  fromUrl === 'en' || fromUrl === 'es'
    ? fromUrl
    : ((localStorage.getItem(KEY) as Lang | null) ??
      (navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en'));

function svg(name: string, size = 20): string {
  const d = FEATURE_ICONS[name] ?? ICON_PATHS[name] ?? '';
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path fill="#C2410C" d="${d}"/></svg>`;
}

function renderIcons() {
  document.querySelectorAll<HTMLElement>('[data-icon]').forEach((el) => {
    el.innerHTML = svg(el.dataset.icon ?? '', 26);
  });
}

// Monthly / yearly switch on the pricing cards.
function setupPeriod() {
  const prices = document.getElementById('prices');
  const buttons = document.querySelectorAll<HTMLButtonElement>('.period button');
  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      buttons.forEach((x) => x.classList.toggle('on', x === b));
      prices?.classList.toggle('yearly', b.dataset.period === 'year');
    }),
  );
}

// Phone-only download bar, hidden while a set of store buttons is on screen.
function setupStickyBar() {
  const bar = document.getElementById('sticky-dl');
  const targets = document.querySelectorAll('.stores');
  if (!bar || !('IntersectionObserver' in window)) return;
  const visible = new Set<Element>();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    bar.classList.toggle('show', visible.size === 0);
  });
  targets.forEach((t) => io.observe(t));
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
  renderIcons();
setupPeriod();
setupStickyBar();
apply();
});

renderIcons();
setupPeriod();
setupStickyBar();
apply();
