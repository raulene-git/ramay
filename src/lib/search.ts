import type { Food } from './types';

const STOP = new Set(['the', 'and', 'of', 'with', 'in', 'a', 'to', 'for', 'made']);
const SAME: Record<string, string> = { yoghurt: 'yogurt', yoghourt: 'yogurt', aubergines: 'aubergine', chilies: 'chilli', chili: 'chilli', tatties: 'potato', spuds: 'potato', crisps: 'crisp', canned: 'tinned', tin: 'tinned' };
const stem = (w: string) => {
  w = SAME[w] ?? w;
  if (w.length > 4 && w.endsWith('oes')) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
};
export const words = (s: string): string[] =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/&/g, ' and ')
    .split(/[^a-z0-9%]+/).filter(w => w && !STOP.has(w)).map(stem);

/** Words that say nothing about what the food is: sizes, pack counts, marketing. */
const NOISE = /^(\d+(x\d+)?(g|kg|ml|l|cl|pk|pack|oz)?|x|g|kg|ml|l|pack|each|new|original|classic|british|finest|quality|fresh|rich|sauce|size|large|small|medium|approx|e)$/;

interface Indexed { f: Food; w: string[]; name: string[]; last: string }
const cache = new WeakMap<Food[], Indexed[]>();
function index(foods: Food[]): Indexed[] {
  let ix = cache.get(foods);
  if (!ix) { ix = foods.map(f => ({ f, name: words(f.name), last: words(f.name.split(',')[0]).at(-1) ?? '', w: words(`${f.name} ${f.brand ?? ''} ${f.extra ?? ''}`) })); cache.set(foods, ix); }
  return ix;
}

/** Ranked search. Every word typed must match the start of a word in the food. */
/** Browse without typing: everyday foods first, then the ones you use most. */
export function browse(foods: Food[], uses: Record<string, number> = {}, limit = 60): Food[] {
  return [...foods].sort((a, b) => (uses[b.id] ?? 0) - (uses[a.id] ?? 0) || Number(!!b.staple) - Number(!!a.staple)).slice(0, limit);
}

export function searchFoods(query: string, foods: Food[], uses: Record<string, number> = {}, limit = 40): Food[] {
  const q = words(query);
  if (!q.length) return [];
  const hits: { f: Food; s: number }[] = [];
  for (const { f, w, name, last } of index(foods)) {
    let s = 0, ok = true;
    for (const t of q) {
      const inName = name.findIndex(x => x.startsWith(t)), any = w.some(x => x.startsWith(t));
      if (!any) { ok = false; break; }
      if (inName >= 0) { s += name[inName] === t ? 6 : 3; if (inName === 0) s += 4; else if (last === t) s += 4.5; } else s += 2;
    }
    if (!ok) continue;
    s -= Math.min(name.length, 14) * 0.5;                    // shorter names are usually the plain version
    if (f.staple) s += 8;
    if (f.src === 'custom') s += 5;
    if (f.src === 'dish') s += 5;
    if (f.src === 'us') s -= 6;
    s += Math.min(uses[f.id] ?? 0, 8) * 2;                   // things you eat often come first
    hits.push({ f, s });
  }
  hits.sort((a, b) => b.s - a.s || a.f.name.length - b.f.name.length);
  return hits.slice(0, limit).map(h => h.f);
}

const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= Math.max(6, Math.max(a, b) * tol);

/** True when calories roughly agree with protein, carbs and fat. Catches typos in crowd-sourced data. */
export function plausible(f: Food): boolean {
  const { kcal, protein, carbs, fat, fibre } = f.n;
  if (kcal < 0 || (f.basis === 'g' && kcal > 905)) return false;
  if (protein == null || carbs == null || fat == null) return false;
  if (f.basis === 'g' && protein + carbs + fat > 106) return false;
  const est = protein * 4 + carbs * 4 + fat * 9 + (fibre ?? 0) * 2;
  // Alcohol has calories that don't show up in protein, carbs or fat.
  if (f.unit === 'ml' && kcal > est && kcal <= 320 && fat < 1) return true;
  return Math.abs(est - kcal) <= Math.max(25, kcal * 0.25);
}

export interface Group { food: Food; similar: Food[] }

/**
 * Folds repeats into one row. Two entries are the same food when brand and meaningful words match
 * and calories are within 8%. The most complete entry leads; the rest stay reachable under "similar".
 */
export function dedupe(foods: Food[]): Group[] {
  const groups: (Group & { key: string })[] = [];
  const full = (f: Food) => Object.values(f.n).filter(v => v != null).length + (f.servings.length ? 1 : 0);
  for (const f of foods) {
    const brand = words(f.brand ?? '');
    const core = [...new Set(words(f.name))].filter(w => !NOISE.test(w) && !brand.includes(w)).sort();
    const key = (brand[0] ?? '') + '|' + core.join(' ');
    const g = groups.find(x => x.key === key && x.food.basis === f.basis && near(x.food.n.kcal, f.n.kcal, 0.08));
    if (!g) groups.push({ key, food: f, similar: [] });
    else if (f.src === 'online' && g.food.src === 'online' && full(f) > full(g.food)) { g.similar.push(g.food); g.food = f; }
    else g.similar.push(f);
  }
  return groups.map(({ food, similar }) => ({ food, similar }));
}
