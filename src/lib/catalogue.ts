import { searchFoods, words } from './search';
import type { Food, Nutrients } from './types';

/**
 * The big product list: about 38,000 UK, Irish and Romanian products from Open Food Facts plus 4,000 American foods from
 * USDA. It is kept as plain text, one product a line, and only the lines that match a search are turned into foods.
 * (Keep it inside an object: the bundler walks a bare string letter by letter, which froze phones for seconds.)
 * It loads separately after the app opens, then works with no signal. Rebuild it with scripts/build_catalogue.py.
 * Line: barcode, name, brand, kcal|protein|carbs|sugars|fat|saturates|fibre|salt per 100, serving, flags (m = ml, r = Romanian).
 */
let text = '', low = '', at: Uint32Array = new Uint32Array(0), lowAt: Uint32Array = new Uint32Array(0), waiting: Promise<void> | null = null;

const starts = (s: string) => { const out: number[] = []; for (let i = s.indexOf('\n'); i >= 0 && i < s.length - 1; i = s.indexOf('\n', i + 1)) out.push(i + 1); return Uint32Array.from(out); };
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/yogh?o?urt/g, 'yogurt').replace(/\bchill?i(es)?\b/g, 'chilli');
export function setCatalogue(raw: string) { text = raw; low = fold(raw); at = starts(text); lowAt = starts(low); if (at.length !== lowAt.length) { text = low = ''; at = lowAt = new Uint32Array(0); } }
export const loadCatalogue = () => (waiting ??= import('../data/catalogue.json').then(m => setCatalogue(m.text)).catch(() => { waiting = null; }));
export const catalogueSize = () => at.length;

const upper = (a: Uint32Array, v: number) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= v) lo = m + 1; else hi = m; } return lo - 1; };
const letter = (c: number) => (c >= 97 && c <= 122) || (c >= 48 && c <= 57);

function food(i: number): Food {
  const from = at[i], [code, name, brand = '', nums = '', serving = '', flags = ''] = text.slice(from, text.indexOf('\n', from)).split('\t');
  const v = nums.split('|').map(x => (x === '' ? null : Number(x))), us = code[0] === 'u';
  const n: Nutrients = { kcal: v[0] ?? 0, protein: v[1] ?? null, carbs: v[2] ?? null, sugars: v[3] ?? null, fat: v[4] ?? null, sat: v[5] ?? null, fibre: v[6] ?? null, salt: v[7] ?? null, calcium: null, iron: null, vitC: null, vitD: null };
  const ml = flags.includes('m');
  return { id: us ? 'us:' + code.slice(1) : 'off:' + code, name, ...(brand ? { brand } : {}), src: us ? 'us' : 'online', basis: 'g', n, servings: serving ? [['Serving', Number(serving)]] : [], ...(ml ? { unit: 'ml' as const } : {}), ...(flags.includes('r') ? { extra: 'romanian romania' } : {}) };
}

/** Every word typed must start a word in the name or brand, as in the main search. */
export function searchCatalogue(query: string, limit = 40, keep: (f: Food) => boolean = () => true): Food[] {
  const q = words(query).filter(w => !/^romania/.test(w)), ro = /romania/i.test(query); if (!low || !q.length || q.every(w => w.length < 2)) return [];
  const loose = q.map(w => (w.length > 3 && w.endsWith('y') ? w.slice(0, -1) : w)), main = loose.reduce((a, b) => (b.length > a.length ? b : a)), hits: [number, number][] = [];
  for (let p = low.indexOf(main); p >= 0;) {
    const i = upper(lowAt, p), from = lowAt[i], end = low.indexOf('\n', p);
    if (!letter(low.charCodeAt(p - 1)) || p === from) {
      const line = low.slice(from, end), name = line.indexOf('\t') + 1;
      if ((!ro || line.endsWith('r')) && loose.every(w => line.includes(w))) { const nameEnd = line.indexOf('\t', name); hits.push([i, (p - from === name ? -12 : 0) + (p - from > nameEnd ? -6 : 0) + (nameEnd - name) * 0.4 + (line[0] === 'u' ? 25 : 0)]); }
      p = low.indexOf(main, end);
    } else p = low.indexOf(main, p + 1);
  }
  if (hits.length > 500) { hits.sort((a, b) => a[1] - b[1]); hits.length = 500; }
  return searchFoods(q.join(' '), hits.map(h => food(h[0])).filter(keep), {}, limit);
}
export function findBarcode(code: string): Food | null {
  const c = code.replace(/^0+/, ''), p = c.length > 5 ? text.indexOf('\n' + c + '\t') : -1;
  return p < 0 ? null : food(upper(at, p + 1));
}
