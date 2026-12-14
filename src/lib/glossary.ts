/**
 * Offline fallback used only in demo mode (no backend configured), or if the
 * translation service is unreachable. It swaps common trade words and phrases;
 * real quotes should go through the AI translation function in supabase/functions/translate.
 */
import type { Lang } from './types';

const ES_EN: [string, string][] = [
  ['mano de obra', 'labor'],
  ['materiales', 'materials'],
  ['material', 'material'],
  ['incluye', 'includes'],
  ['anticipo', 'deposit'],
  ['pintar', 'paint'],
  ['pintura', 'paint'],
  ['sala', 'living room'],
  ['comedor', 'dining room'],
  ['cocina', 'kitchen'],
  ['baño', 'bathroom'],
  ['recámara', 'bedroom'],
  ['cuarto', 'room'],
  ['techo', 'roof'],
  ['techos', 'roofs'],
  ['pared', 'wall'],
  ['paredes', 'walls'],
  ['piso', 'floor'],
  ['pisos', 'floors'],
  ['azulejo', 'tile'],
  ['concreto', 'concrete'],
  ['albañilería', 'masonry'],
  ['albañil', 'mason'],
  ['ladrillos', 'bricks'],
  ['ladrillo', 'brick'],
  ['piedra', 'stone'],
  ['demolición', 'demolition'],
  ['demoler', 'demolish'],
  ['banqueta', 'sidewalk'],
  ['entrada', 'driveway'],
  ['cerca', 'fence'],
  ['barda', 'fence'],
  ['jardín', 'yard'],
  ['pasto', 'grass'],
  ['podar', 'trim'],
  ['limpieza', 'cleaning'],
  ['limpiar', 'clean'],
  ['instalar', 'install'],
  ['instalación', 'installation'],
  ['reparar', 'repair'],
  ['reparación', 'repair'],
  ['reemplazar', 'replace'],
  ['quitar', 'remove'],
  ['tablaroca', 'drywall'],
  ['plomería', 'plumbing'],
  ['tubería', 'piping'],
  ['electricidad', 'electrical'],
  ['ventana', 'window'],
  ['ventanas', 'windows'],
  ['puerta', 'door'],
  ['puertas', 'doors'],
  ['por hora', 'per hour'],
  ['por día', 'per day'],
  ['pies cuadrados', 'square feet'],
  ['metros cuadrados', 'square meters'],
  ['días', 'days'],
  ['día', 'day'],
  ['semana', 'week'],
  ['ayudante', 'helper'],
  ['trabajador', 'worker'],
  ['experiencia', 'experience'],
  ['herramienta', 'tool'],
  ['herramientas', 'tools'],
  ['y', 'and'],
  ['con', 'with'],
  ['de', 'of'],
  ['el', 'the'],
  ['la', 'the'],
  ['los', 'the'],
  ['las', 'the'],
];

const EN_ES: [string, string][] = ES_EN.filter(([, en]) => en !== 'the' && en !== 'of').map(
  ([es, en]) => [en, es],
);

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function glossaryTranslate(text: string, from: Lang, to: Lang): string {
  if (!text.trim() || from === to) return text;
  const pairs = from === 'es' ? ES_EN : EN_ES;
  const map = new Map(pairs.map(([a, b]) => [a.toLowerCase(), b]));
  const keys = [...map.keys()].sort((a, b) => b.length - a.length).map(escape);
  // Single pass so a replaced word is never translated twice.
  const re = new RegExp(`(?<![\\p{L}])(${keys.join('|')})(?![\\p{L}])`, 'giu');
  return text.replace(re, (word: string) => {
    const dst = map.get(word.toLowerCase()) ?? word;
    return word[0] === word[0].toUpperCase() && word[0] !== word[0].toLowerCase()
      ? dst[0].toUpperCase() + dst.slice(1)
      : dst;
  });
}
